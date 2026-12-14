/**
 * Editable landing-page CMS content.
 *
 * These shapes mirror every in-scope text string on the landing page
 * (`src/App.tsx`, the unauthenticated `AuthForm` view), excluding the top nav.
 *
 * The DEFAULT_* constants below reproduce the exact current copy and act as the
 * canonical fallback: the landing page renders them instantly (TanStack Query
 * `initialData`) and the Supabase `site_content` row only stores admin overrides.
 *
 * `­` = soft hyphen (invisible hyphenation hint), `’` = typographic apostrophe.
 */

export interface LandingFeature {
  title: string
  lead: string
}

export interface LandingContent {
  hero: {
    /** Mobile tagline; `\n` renders as a line break (uppercased via CSS). */
    taglineMobile: string
    /** Desktop word-pills — exactly 4, mapped to fixed positioned slots. */
    taglineWords: string[]
    /** Desktop subtitle under the tagline (Gaegu); `\n` = line break. */
    subtitle: string
    ctaLabel: string
    registerPrompt: string
    registerSubmit: string
    loginLinkPrefix: string
    loginLinkLabel: string
  }
  registrationComplete: {
    title: string
    body: string
    hint: string
    loginLabel: string
  }
  login: {
    title: string
    subtitle: string
    emailLabel: string
    passwordLabel: string
    forgotPrefix: string
    forgotLabel: string
    submit: string
    registerPrefix: string
    registerLabel: string
  }
  /** Desktop feature row — exactly 3 (anonym / moderiert / Schweiz), each with a confetti icon. */
  features: LandingFeature[]
  about: {
    /** Desktop title over the intro columns (Gaegu, uppercase like the hero). */
    title: string
    /**
     * Exactly 3 paragraphs — the text section on both desktop and the mobile
     * landing page; the word "Remy" is auto-styled in cursive on desktop.
     */
    paragraphs: string[]
    /** Short reassurance points, each rendered with a hand-drawn checkmark. */
    checklist: string[]
    /** Short paragraphs under the checklist (mobile), same style as the copy;
     *  `\n` = line break. The second one (professionals) also shows on desktop. */
    notes: string[]
    /** Desktop: personal "Wer steht hinter Remy?" section (right column, after
     *  the professionals' note). */
    story: {
      title: string
      text: string
    }
    /** Call-to-action below the checklist (mobile): a line of copy + button. */
    cta: {
      text: string
      button: string
    }
    /** Link under the professionals' note: opens the register form with the
     *  therapist box pre-ticked. */
    proLink?: string
  }
}

export interface FooterContent {
  /** Short project description — crawlable entity text on every page. */
  description: string
  /** "Forum" link — currently only shown in the mobile landing footer. */
  forumLabel: string
  forumHref: string
  aboutLabel: string
  aboutHref: string
  impressumLabel: string
  impressumHref: string
  datenschutzLabel: string
  datenschutzHref: string
  madeByPrefix: string
  madeByName: string
}

export const DEFAULT_LANDING_CONTENT: LandingContent = {
  hero: {
    taglineMobile: 'Du machst eine\nPsycho­therapie?',
    taglineWords: ['Du', 'machst', 'eine', 'Psycho­therapie?'],
    subtitle: 'Tausche dich mit anderen\nanonym aus',
    ctaLabel: 'Austauschen?',
    registerPrompt: 'Melde dich anonym und sicher an.',
    registerSubmit: 'Registrieren',
    loginLinkPrefix: 'Schon registriert? Zum ',
    loginLinkLabel: 'Login',
  },
  registrationComplete: {
    title: 'Registrierung erfolgreich!',
    body: 'Bitte überprüfe deine E-Mails und klicke auf den Bestätigungslink.',
    hint: 'Nach der Bestätigung kannst du dich einloggen.',
    loginLabel: 'Login',
  },
  login: {
    title: 'REMY',
    subtitle: 'Willkommen zurück!',
    emailLabel: 'E-Mail',
    passwordLabel: 'Passwort',
    forgotPrefix: 'Passwort vergessen? ',
    forgotLabel: 'Zurücksetzen',
    submit: 'Einloggen',
    registerPrefix: 'Noch kein Konto? ',
    registerLabel: 'Registrieren',
  },
  features: [
    { title: 'Anonym', lead: 'Auf Remy schreibst du anonym. Deine Identität ist geschützt.' },
    { title: 'Moderiert', lead: 'Remy ist moderiert. Jeder Beitrag wird vor der Veröffent­lichung von der Moderation geprüft.' },
    { title: 'Schweiz', lead: 'Remy wurde für die Schweiz konzipiert. Alle interessierten User sind willkommen.' },
  ],
  about: {
    title: 'Um was es geht',
    paragraphs: [
      'Über 400’000 Men­schen in der Schweiz machen eine Psycho­therapie. Aber wenige reden darüber, ver­ständ­licher­weise.',
      'Therapie ist oft kompli­ziert, lang­wierig und kann ver­unsichern. ==Remy ist der Ort, an dem du dich anonym aus­tauschen kannst.== Über das, was dich be­schäftigt. Über Therapeut:innen. Über den Weg, den du gehst.',
      'Remy ist eine un­ab­hängige Patienten­initiative für die Schweiz.',
    ],
    checklist: [
      'Auf Remy schreibst du anonym',
      'Remy ist moderiert',
      'Remy ist eine Schweizer Plattform',
    ],
    notes: [
      'Remy ist für die Schweiz konzipiert. User aus anderen Ländern sind selbstverständlich auch herzlich willkommen.',
      'Ich bin eine ==Fach­person.==\nDarf ich auch rein­schauen?\n\nJa, gerne. Bitte mache dich aber durch die Regis­trierung als Fach­person erkenntlich, wenn du Beiträge verfasst. Als registrierte Fach­person bist du nicht anonym.',
    ],
    story: {
      title: 'Wer steht hinter Remy?',
      text: 'Mit richtigem Namen heisse ich anders. Aber nennt mich Remy. Ich bin in frühem Erwachsenen­alter psychisch erkrankt und seither immer wieder bei unterschiedlichen Therapeut:innen in Therapie gewesen, auch in Kliniken. Die Erfahrungen waren von Person zu Person derart unterschiedlich, dass ich mich dazu entschlossen habe, dieses Forum ins Leben zu rufen, um ein wenig mehr Transparenz in die Therapie­landschaft zu bringen. Es soll allen Beteiligten und Interessierten helfen, sich besser zu orientieren.',
    },
    cta: {
      text: 'Möchtest du dich mit anderen rund um das Thema Psychotherapie austauschen oder einfach ein bisschen in den Beiträgen lesen?\n\nDann melde dich hier an, herzlich willkommen!',
      button: 'Anmelden',
    },
    proLink: 'Als Fach­person registrieren',
  },
}

export const DEFAULT_FOOTER_CONTENT: FooterContent = {
  description:
    'Remy ist eine unabhängige Patienteninitiative für die Schweiz – das anonyme, moderierte Forum für Menschen in Psychotherapie.',
  forumLabel: 'Forum',
  forumHref: '/',
  aboutLabel: 'Über Remy',
  aboutHref: '/about',
  impressumLabel: 'Impressum',
  impressumHref: '/impressum',
  datenschutzLabel: 'Datenschutz',
  datenschutzHref: '/datenschutz',
  madeByPrefix: 'Umsetzung von',
  madeByName: 'Studio LUMINELLI',
}
