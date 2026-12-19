/**
 * Shared Clerk authentication appearance configuration for Login and Register.
 * Ensures crisp contrast across both light (Bone/Paper) and dark (Obsidian/Charcoal) themes.
 */
export function getClerkAuthAppearance(isDark) {
  return {
    variables: {
      colorPrimary: '#C84B31',
      colorBackground: isDark ? '#1B1A18' : '#FFFDF8',
      colorText: isDark ? '#FFFDF8' : '#181715',
      colorTextSecondary: isDark ? 'rgba(255, 253, 248, 0.72)' : 'rgba(24, 23, 21, 0.68)',
      colorTextOnPrimaryBackground: '#FFFDF8',
      colorInputBackground: isDark ? '#111110' : '#F5F2EB',
      colorInputText: isDark ? '#FFFDF8' : '#181715',
      colorNeutral: isDark ? '#FFFDF8' : '#181715',
      colorDanger: '#E56347',
      borderRadius: '1rem',
      fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
    },
    elements: {
      rootBox: 'w-full flex justify-center',
      cardBox:
        'w-full max-w-md rounded-2xl sm:rounded-3xl border border-ink/12 dark:border-white/14 bg-paper dark:bg-charcoal shadow-2xl overflow-hidden',
      card: 'w-full bg-paper dark:bg-charcoal shadow-none rounded-none border-0 p-6 sm:p-8',
      headerTitle:
        'font-display font-extrabold text-xl uppercase tracking-tight text-ink dark:text-paper',
      headerSubtitle: 'font-serif italic text-sm text-ink/70 dark:text-white/75',
      socialButtonsBlockButton:
        'btn-liquid-glass rounded-full border border-ink/15 dark:border-white/20 text-ink dark:text-paper hover:border-terracotta/60 transition-all',
      socialButtonsBlockButtonText: 'font-sans font-semibold text-xs sm:text-sm text-ink dark:text-paper',
      socialButtonsProviderIcon__apple: 'dark:invert',
      dividerLine: 'bg-ink/15 dark:bg-white/18',
      dividerText: 'font-mono text-xs uppercase tracking-wider text-ink/55 dark:text-white/60',
      formFieldLabel: 'font-mono text-xs font-semibold text-ink/85 dark:text-paper',
      formFieldInput:
        'rounded-xl bg-bone dark:bg-obsidian border border-ink/18 dark:border-white/20 text-ink dark:text-paper placeholder:text-ink/45 dark:placeholder:text-white/45 focus:border-terracotta focus:ring-1 focus:ring-terracotta',
      formFieldInputShowPasswordButton:
        'text-ink/70 dark:text-white/80 hover:text-terracotta dark:hover:text-[#E56347]',
      formFieldInputShowPasswordIcon: 'text-ink/70 dark:text-white/80',
      badge:
        'bg-ink/10 dark:bg-white/12 text-ink/80 dark:text-paper border border-ink/10 dark:border-white/18',
      formButtonPrimary:
        'btn-liquid-primary text-xs font-display font-bold uppercase tracking-wider rounded-full py-2.5',
      footer: 'bg-bone/70 dark:bg-obsidian/70 border-t border-ink/10 dark:border-white/12',
      footerActionText: 'text-xs text-ink/70 dark:text-white/75',
      footerActionLink: 'text-xs font-semibold text-terracotta dark:text-[#E56347] hover:underline',
      identityPreviewText: 'text-ink dark:text-paper',
      identityPreviewEditButton: 'text-terracotta dark:text-[#E56347]',
      formResendCodeLink: 'text-terracotta dark:text-[#E56347]',
      otpCodeFieldInput:
        'rounded-xl bg-bone dark:bg-obsidian border border-ink/20 dark:border-white/22 text-ink dark:text-paper',
    },
  };
}
