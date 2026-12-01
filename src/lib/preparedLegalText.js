// PREPARED, NOT LIVE. Nothing in the app or the prerender imports this file
// (scripts/test-legal-pages.mjs checks). It holds draft text for two things
// that do not exist yet, so the legal copy is ready when the code is:
//
//   paidAccess    a paid plan for visitors (none today)
//   alertsConsent wait alerts by browser push or email (code merged 2026-12-01,
//                 hidden until their settings exist; the privacy page's
//                 wait-alerts paragraph already describes what they store)
//
// Before using either: match every sentence to what the code does, add the
// section to the terms or privacy page in both languages, and have a lawyer
// review it. California's automatic renewal law expects online cancellation
// for anything sold online that renews, so a paid plan needs a cancel button
// (for example Stripe's customer portal), not email only.

export const PREPARED_LEGAL_TEXT = {
  paidAccess: {
    status: 'draft',
    en: {
      heading: 'Paid plans, renewals, refunds and cancellation',
      paragraphs: [
        'Paid plans are billed through Stripe at the price shown at checkout, in U.S. dollars, and renew automatically each month or year, as shown at checkout, until you cancel.',
        'You can cancel at any time from the billing link in your receipt email or on the account page. Cancelling stops the next renewal, and you keep access until the end of the period you paid for.',
        'If you cancel within 7 days of your first payment, email hello@borderpulse.com for a full refund. Other partial periods are not refunded unless the law requires it.',
        'Before a price changes, you will be told by email, and the new price applies from your next renewal.',
      ],
    },
    es: {
      heading: 'Planes de pago, renovaciones, reembolsos y cancelación',
      paragraphs: [
        'Los planes de pago se cobran con Stripe al precio que muestra el pago, en dólares estadounidenses, y se renuevan solos cada mes o cada año, como lo muestra el pago, hasta que canceles.',
        'Puedes cancelar en cualquier momento desde el enlace de cobro en tu recibo por correo o en la página de tu cuenta. Al cancelar se detiene la siguiente renovación y conservas el acceso hasta el final del periodo que pagaste.',
        'Si cancelas dentro de los 7 días posteriores a tu primer pago, escribe a hello@borderpulse.com para un reembolso completo. Otros periodos parciales no se reembolsan salvo que la ley lo exija.',
        'Antes de que cambie un precio, se te avisará por correo, y el nuevo precio aplica desde tu siguiente renovación.',
      ],
    },
  },
  alertsConsent: {
    status: 'draft',
    en: {
      checkbox: 'Send me an alert when the wait at this crossing drops below the time I chose. I can turn it off at any time.',
      privacy: [
        'Wait alerts are optional. To send one, Border Pulse stores the crossing, the lane and the wait you chose, together with a browser push subscription (for push alerts) or your email address (for email alerts). It uses them only to send the alerts you asked for.',
        'Every alert has a way to turn it off: the bell on the crossing page for push, or the link in each email. Turning an alert off deletes its subscription.',
      ],
    },
    es: {
      checkbox: 'Envíame un aviso cuando la línea de este cruce baje del tiempo que elegí. Puedo apagarlo cuando quiera.',
      privacy: [
        'Los avisos de la línea son opcionales. Para enviarlos, Border Pulse guarda el cruce, el carril y el tiempo que elegiste, junto con una suscripción de notificaciones del navegador (para avisos push) o tu correo (para avisos por correo). Los usa solo para enviarte los avisos que pediste.',
        'Cada aviso tiene una forma de apagarse: la campana en la página del cruce para push, o el enlace en cada correo. Al apagar un aviso se borra su suscripción.',
      ],
    },
  },
};
