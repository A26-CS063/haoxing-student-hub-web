import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { AlertCircle, Bot, Loader2, MessageCircle, RotateCcw, Send } from 'lucide-react';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { publicService } from '@/services/public/publicService';

const MIN_QUESTION_LENGTH = 3;
const MAX_QUESTION_LENGTH = 500;

const QUICK_PROMPTS = [
  'Bagaimana cara daftar & ikut pre-test?',
  'Apa perbedaan kelas online dan offline?',
  'Apakah tersedia program persiapan ujian HSK?',
] as const;

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: string[];
  responseTimeMs?: number;
}

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  content:
    'Halo! Saya Asisten AI Haoxing. Tanyakan seputar program belajar Mandarin, jadwal kelas, sistem pre-test, atau cara pendaftaran.',
};

interface PublicFaqChatProps {
  waLink?: string | null;
}

export function PublicFaqChat({ waLink }: PublicFaqChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastFailedQuestion, setLastFailedQuestion] = useState<string | null>(null);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const msgCounterRef = useRef<number>(1);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages, isLoading]);

  const sendQuestion = async (
    rawText: string,
    options: {
      isRetry?: boolean;
    } = {},
  ): Promise<void> => {
    const trimmed = rawText.trim();

    if (trimmed.length < MIN_QUESTION_LENGTH || trimmed.length > MAX_QUESTION_LENGTH) {
      setErrorMsg(`Pertanyaan harus terdiri dari ${MIN_QUESTION_LENGTH} hingga ${MAX_QUESTION_LENGTH} karakter.`);
      return;
    }

    if (isLoading) return;

    setErrorMsg(null);
    setLastFailedQuestion(null);

    if (!options.isRetry) {
      const userMsg: ChatMessage = {
        id: `user-${msgCounterRef.current++}`,
        role: 'user',
        content: trimmed,
      };
      setMessages((prev) => [...prev, userMsg]);
      setInput('');
    }

    setIsLoading(true);
    try {
      const res = await publicService.askFaq({
        pertanyaan: trimmed,
      });
      const answerText =
        res.jawaban?.trim() || res.answer?.trim() || 'Maaf, Asisten AI belum dapat menghasilkan jawaban saat ini.';

      const aiMsg: ChatMessage = {
        id: res.faqId || `ai-${msgCounterRef.current++}`,
        role: 'assistant',
        content: answerText,
        sources: Array.isArray(res.sumber) ? res.sumber.filter(Boolean) : [],
        responseTimeMs: res.responseTimeMs,
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Gagal menghubungi Asisten AI. Silakan coba lagi.';
      setErrorMsg(message);
      setLastFailedQuestion(trimmed);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    void sendQuestion(input);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>): void => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendQuestion(input);
    }
  };

  const handleReset = (): void => {
    if (isLoading) return;
    setMessages([WELCOME_MESSAGE]);
    setInput('');
    setErrorMsg(null);
    setLastFailedQuestion(null);
  };

  const trimmedLength = input.trim().length;
  const hasConversation = messages.length > 1;

  return (
    <Card className="flex flex-col overflow-hidden rounded-xl shadow-none lg:sticky lg:top-24">
      <CardHeader className="border-b pb-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="bg-primary/10 text-primary flex size-9 shrink-0 items-center justify-center rounded-lg">
              <Bot className="size-5" aria-hidden="true" />
            </div>
            <div>
              <CardTitle className="font-heading flex items-center gap-2 text-lg font-medium tracking-tight">
                Tanya Asisten AI
              </CardTitle>
              <CardDescription className="text-xs">
                Jawaban instan seputar program, jadwal & pendaftaran Haoxing.
              </CardDescription>
            </div>
          </div>

          {hasConversation && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={handleReset}
              disabled={isLoading}
              aria-label="Reset percakapan"
              title="Reset percakapan"
              className="text-muted-foreground hover:text-foreground size-8 shrink-0"
            >
              <RotateCcw className="size-4" />
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-4 p-0">
        <div
          ref={scrollContainerRef}
          className="flex max-h-[360px] min-h-[260px] flex-col gap-3 overflow-y-auto px-5 py-4"
          aria-live="polite"
        >
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div key={msg.id} className={cn('flex flex-col gap-1.5', isUser ? 'items-end' : 'items-start')}>
                <div
                  className={cn(
                    'max-w-[88%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-line',
                    isUser
                      ? 'bg-primary text-primary-foreground rounded-br-xs'
                      : 'bg-muted/40 text-foreground rounded-bl-xs border',
                  )}
                >
                  {msg.content}
                </div>

                {!isUser && ((msg.sources && msg.sources.length > 0) || typeof msg.responseTimeMs === 'number') && (
                  <div className="flex flex-wrap items-center gap-1.5 px-1">
                    {msg.sources?.map((src) => (
                      <Badge
                        key={src}
                        variant="outline"
                        className="text-muted-foreground rounded-md px-1.5 py-0 text-[10px] font-normal"
                      >
                        {src}
                      </Badge>
                    ))}
                    {typeof msg.responseTimeMs === 'number' && (
                      <span className="text-muted-foreground font-mono text-[10px]">
                        {(msg.responseTimeMs / 1000).toFixed(1)}d
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {isLoading && (
            <div className="flex items-start">
              <div className="bg-muted/40 text-muted-foreground flex items-center gap-2 rounded-xl rounded-bl-xs border px-3.5 py-2.5 text-sm">
                <Loader2 className="text-primary size-4 animate-spin" />
                <span>Sedang menyiapkan jawaban AI...</span>
              </div>
            </div>
          )}

          {!hasConversation && !isLoading && (
            <div className="mt-1 flex flex-col gap-2">
              <span className="text-muted-foreground text-[11px] font-medium">Coba tanyakan:</span>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendQuestion(prompt)}
                    className="bg-background text-foreground hover:border-primary/40 hover:bg-muted/50 rounded-lg border px-2.5 py-1.5 text-left text-xs transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {errorMsg && (
          <div className="px-5">
            <Alert variant="destructive" className="py-2.5">
              <AlertCircle className="size-4" />
              <AlertDescription className="flex flex-col gap-2 text-xs">
                <span>{errorMsg}</span>
                {lastFailedQuestion && (
                  <div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        void sendQuestion(lastFailedQuestion, {
                          isRetry: true,
                        })
                      }
                      disabled={isLoading}
                      className="border-destructive/40 bg-background text-destructive hover:bg-destructive/10 h-7 rounded-md px-2.5 text-xs"
                    >
                      Coba lagi
                    </Button>
                  </div>
                )}
              </AlertDescription>
            </Alert>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-2 border-t px-5 py-4">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={2}
            maxLength={MAX_QUESTION_LENGTH}
            disabled={isLoading}
            placeholder="Tulis pertanyaanmu di sini... (Enter untuk kirim)"
            aria-label="Pertanyaan untuk Asisten AI"
            className="min-h-[64px] resize-none text-sm"
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground font-mono text-[11px]">
              {trimmedLength}/{MAX_QUESTION_LENGTH}
            </span>
            <Button
              type="submit"
              size="sm"
              disabled={isLoading || trimmedLength < MIN_QUESTION_LENGTH}
              className="h-9 gap-1.5 rounded-lg px-4 font-medium"
            >
              {isLoading ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  Mengirim...
                </>
              ) : (
                <>
                  Kirim
                  <Send className="size-3.5" />
                </>
              )}
            </Button>
          </div>
        </form>
      </CardContent>

      {waLink && (
        <CardFooter className="bg-muted/20 border-t px-5 py-3">
          <p className="text-muted-foreground flex w-full items-center justify-between gap-2 text-xs">
            <span>Butuh konsultasi langsung?</span>
            <a
              href={waLink}
              target="_blank"
              rel="noopener noreferrer"
              className="text-foreground hover:text-primary inline-flex items-center gap-1 font-medium underline-offset-4 hover:underline"
            >
              <MessageCircle className="size-3.5" aria-hidden="true" />
              Chat Admin WA
            </a>
          </p>
        </CardFooter>
      )}
    </Card>
  );
}
