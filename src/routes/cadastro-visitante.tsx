import { createFileRoute } from '@tanstack/react-router';
import { GuestRegistrationPage } from '@/components/guest/GuestRegistrationPage';

export const Route = createFileRoute('/cadastro-visitante')({
  head: () => ({
    meta: [
      { title: 'Cadastro de visitante | CøndouZ' },
      { name: 'description', content: 'Cadastro individual por convite: verificação de segurança, dados pessoais e identificação do visitante.' },
      { name: 'robots', content: 'noindex, nofollow' },
      { name: 'referrer', content: 'no-referrer' },
      { property: 'og:title', content: 'Cadastro de visitante | CøndouZ' },
      { property: 'og:description', content: 'Portal do visitante: cadastro e etapas de identificação por convite.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
    links: [{ rel: 'manifest', href: '/guest.webmanifest' }],
  }),
  component: GuestRegistrationPage,
});
