import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Bot, Mic, Send, ShieldCheck, Sparkles } from "lucide-react";
import ReactMarkdown from "react-markdown";

import { DemoLayout } from "@/components/layout/DemoLayout";

export const Route = createFileRoute("/atendente")({
  head: () => ({
    meta: [
      { title: "Atendente IA | Taguá Life Center" },
      { name: "description", content: "Interface demonstrativa do assistente virtual do condomínio." },
      { property: "og:title", content: "Atendente IA | Taguá Life Center" },
      { property: "og:description", content: "Converse com o assistente do seu condomínio." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AssistantPage,
});

type Message = { id: string; role: "assistant" | "user"; content: string };

const initialMessage: Message = {
  id: "welcome",
  role: "assistant",
  content: "Olá, Ricardo. Sou a interface do **Atendente IA**.\n\nEsta é uma demonstração: a inteligência artificial ainda não está conectada. Você pode explorar a conversa sem enviar ou armazenar seus dados.",
};

const suggestions = ["Como faço uma reserva?", "Quero liberar um visitante", "Onde está minha encomenda?"];

function AssistantPage() {
  const [messages, setMessages] = useState<Message[]>([initialMessage]);
  const [input, setInput] = useState("");

  const sendMessage = (event: FormEvent) => {
    event.preventDefault();
    const text = input.trim();
    if (!text) return;
    setMessages((current) => [
      ...current,
      { id: crypto.randomUUID(), role: "user", content: text },
      {
        id: crypto.randomUUID(),
        role: "assistant",
        content: "Sua mensagem apareceu apenas nesta **demonstração local**. Quando a integração for ativada, poderei orientar você sobre reservas, acessos, encomendas e serviços do condomínio.",
      },
    ]);
    setInput("");
  };

  return (
    <DemoLayout>
      <main className="app-shell flex min-h-[calc(100vh-10rem)] flex-col pb-2 pt-4">
        <div className="flex items-center justify-between gap-3">
          <Link to="/" className="inline-flex min-h-9 items-center gap-2 text-xs font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Início</Link>
          <span className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-primary"><Sparkles className="size-3" /> Interface demo</span>
        </div>

        <section className="mt-3 flex items-center gap-3 rounded-2xl border border-primary/30 bg-primary/5 p-4">
          <span className="glow-primary inline-flex size-11 shrink-0 items-center justify-center rounded-2xl border border-primary/40 bg-card text-primary"><Bot className="size-6" /></span>
          <div><h1 className="text-lg font-extrabold">Atendente IA</h1><p className="mt-0.5 text-[10px] text-muted-foreground">Assistente do Taguá Life Center · não conectado</p></div>
        </section>

        <section className="flex-1 space-y-3 py-5" aria-label="Conversa demonstrativa" aria-live="polite">
          {messages.map((message) => (
            <article key={message.id} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[88%] rounded-2xl px-4 py-3 text-xs leading-relaxed [&_p]:m-0 ${message.role === "user" ? "rounded-br-md bg-primary font-medium text-primary-foreground" : "premium-card rounded-bl-md text-foreground"}`}>
                {message.role === "assistant" ? <ReactMarkdown>{message.content}</ReactMarkdown> : <p>{message.content}</p>}
              </div>
            </article>
          ))}
        </section>

        <div className="mb-3 flex gap-2 overflow-x-auto pb-1" aria-label="Sugestões de mensagem">
          {suggestions.map((suggestion) => <button key={suggestion} type="button" onClick={() => setInput(suggestion)} className="min-h-8 shrink-0 rounded-full border border-border bg-secondary/45 px-3 text-[10px] text-muted-foreground hover:text-foreground">{suggestion}</button>)}
        </div>

        <form onSubmit={sendMessage} className="premium-card flex items-end gap-2 rounded-2xl p-2">
          <label htmlFor="assistant-message" className="sr-only">Mensagem para o Atendente IA</label>
          <textarea id="assistant-message" value={input} onChange={(event) => setInput(event.target.value)} rows={1} maxLength={500} placeholder="Escreva sua mensagem..." className="max-h-24 min-h-10 min-w-0 flex-1 resize-none bg-transparent px-2 py-2.5 text-xs text-foreground outline-hidden placeholder:text-muted-foreground" />
          <button type="button" disabled title="Comandos de voz em integração futura" aria-label="Comandos de voz indisponíveis" className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl text-muted-foreground opacity-45"><Mic className="size-5" /></button>
          <button type="submit" disabled={!input.trim()} aria-label="Enviar mensagem demonstrativa" className="glow-primary inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground disabled:opacity-40"><Send className="size-4" /></button>
        </form>
        <p className="mt-2 flex items-start justify-center gap-1.5 text-center text-[8px] leading-relaxed text-muted-foreground"><ShieldCheck className="mt-px size-3 shrink-0" /> Mensagens não são enviadas nem armazenadas. IA e voz dependem de integração futura.</p>
      </main>
    </DemoLayout>
  );
}
