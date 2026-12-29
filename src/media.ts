/** Whether the screen is phone-sized, matching Tailwind's `sm` breakpoint. */
export const isPhone = () => window.matchMedia('(max-width: 639px)').matches
