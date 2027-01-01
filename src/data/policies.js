// The dates mark editorial changes. A site rebuild should not revise a policy.
export const policies = [
  {
    slug: 'terms',
    label: 'Terms',
    title: 'Terms & conditions',
    updated: '2026-12-22',
    description: 'How project quotes, changes, payments and handover work at ctrldone, and what you can do with material on this website.',
    lead: 'A message starts a conversation. Before you commit to a project, we put the work, the price and the timing in writing.',
    action: 'Ask about these terms',
    subject: 'Question about project terms',
    sections: [
      {
        id: 'agreement', heading: 'What you’re agreeing to',
        paragraphs: [
          'These terms cover the public website of ctrldone, a digital agency in Cairo, Egypt. You can explore our work, ask the assistant a question or send a brief without placing an order.',
          'The assistant can explain our services. Only the team can confirm a quote, a start date or a change to a project. Your written project agreement takes priority over the general information here.'
        ]
      },
      {
        id: 'scope', heading: 'Changes to the brief',
        paragraphs: [
          'Say we’ve agreed to build a booking page. Connecting it to a second calendar might change both the cost and the launch date. Ask us to confirm the difference in writing before approving the extra work.',
          'If we need feedback, access or content from you to meet a deadline, a delay in getting it can change the schedule.'
        ]
      },
      {
        id: 'payment', heading: 'Fees and outside costs',
        paragraphs: [
          'Check your quote for payment dates and what the fee covers. A domain renewal, an ad budget or a paid software subscription may be billed separately. If a cost is unclear, check with us before you approve it.'
        ]
      },
      {
        id: 'ownership', heading: 'Files, code and licences',
        paragraphs: [
          'Please share only material you have permission to use. Your agreement sets out which files and rights you receive at handover. If you need editable designs, source code or control of a hosting account, include that in the brief.',
          'Fonts, libraries, photographs and other third-party material can have their own licences. The same applies to examples on this site. Ask the rights holder before reusing them.'
        ]
      },
      {
        id: 'use', heading: 'Using this site',
        paragraphs: [
          'Please don’t disrupt the site, send spam or try to access private information. If you spot a security issue, send us a private report.',
          'Examples on the site illustrate what a project can involve. Results such as sales or search rankings depend on factors outside our control. These terms leave your mandatory legal rights in place.'
        ],
        link: { href: '/security/', label: 'Report a security issue' }
      }
    ]
  },
  {
    slug: 'privacy',
    label: 'Privacy',
    title: 'Privacy policy',
    updated: '2026-12-22',
    description: 'What happens to your details when you visit ctrldone, prepare a WhatsApp brief, use the assistant or email our team.',
    lead: 'You can browse without an account. If you get in touch, where your information goes depends on how you contact us.',
    action: 'Make a privacy request',
    subject: 'Privacy request',
    sections: [
      {
        id: 'enquiries', heading: 'Your project brief',
        paragraphs: [
          'Our contact form puts your name, service choices, timeframe and project notes into a message in your browser. It also includes the email address or phone number you give us. We ask for at least one of them so we can reply.',
          '“Send request” sends the brief through Cloudflare to our team, where it may be stored and emailed to us by our email provider.',
          '“Review on WhatsApp” puts the brief in a link and opens it with WhatsApp. WhatsApp receives the text at that point and the link may appear in your browser history. Our team sees the message when you send it.',
          'If you’d rather edit it elsewhere, “Copy brief” copies the text to your clipboard. You can also email us directly. Keep passwords, customer records and payment details out of your brief.'
        ]
      },
      {
        id: 'analytics', heading: 'Visit statistics',
        paragraphs: [
          'We may use Cloudflare Web Analytics to see which pages are visited, where visits come from and how fast pages load. It doesn’t use cookies.'
        ]
      },
      {
        id: 'assistant', heading: 'When you use Ask',
        paragraphs: [
          'To answer a question, the site can send up to eight recent messages, including replies, to our AI assistant service on Cloudflare Workers. Some requests, like asking to speak to the team, are handled in your browser.',
          'Closing Ask keeps the conversation available as you move between pages. Reloading clears the on-screen conversation. It doesn’t erase requests the service has already received.',
          'If you open WhatsApp from Ask, the link includes the chat language and an excerpt from up to eight recent messages. You can edit the message before sending it to our team.'
        ]
      },
      {
        id: 'visits', heading: 'When you browse',
        paragraphs: [
          'Cloudflare delivers and protects this site. It processes technical details such as your IP address, browser information, the page requested and the time of the request to serve pages and detect abuse.'
        ],
        link: { href: '/cookies/', label: 'Cookies and browser storage' }
      },
      {
        id: 'records', heading: 'Who uses your details and why',
        paragraphs: [
          'The ctrldone team in Cairo, Egypt, uses your contact details and messages to answer questions, prepare a quote and carry out work you agree to. We use technical records to keep the site running and investigate problems.',
          'Our hosting, assistant and email providers process information to deliver those services. WhatsApp handles messages under its own privacy policy. Depending on the service, processing may take place outside your country.',
          'How long we need a record depends on its purpose. An open enquiry needs its message history. A project may also need records for support, accounting, a legal obligation or a dispute. Service providers may keep their own logs.'
        ]
      },
      {
        id: 'requests', heading: 'Ask about your information',
        paragraphs: [
          'To ask for a copy, correction or deletion, or to object to a use of your details, email support. Tell us how and roughly when you contacted us so we can find the right conversation. We may need to verify it’s yours.',
          'What we can change or delete depends on the law that applies and any records we have to keep. You can also raise a concern with your local data protection authority.'
        ]
      }
    ]
  },
  {
    slug: 'cookies',
    label: 'Cookies',
    title: 'Cookie policy',
    updated: '2026-12-22',
    description: 'How Cloudflare security cookies work on ctrldone, what the Ask button saves in your browser and how to clear it.',
    lead: 'If you move the Ask button, it stays where you left it. You can undo that here without clearing the rest of your browser data.',
    action: 'Ask about site data',
    subject: 'Cookies and site data',
    sections: [
      {
        id: 'position', heading: 'The position of Ask',
        paragraphs: [
          'Dragging the button or moving it with the arrow keys saves two numbers under the name “ctrldone-chat” in local storage. They tell your browser where to place the button. This entry contains no messages or contact details.',
          'Local storage stays in this browser until you reset the position or clear site data. Resetting the button leaves your open conversation alone.'
        ],
        resetPosition: true
      },
      {
        id: 'security', heading: 'Security cookies',
        paragraphs: [
          'Cloudflare may check that a visit comes from a person. If you pass a check, a cookie called “cf_clearance” can remember the result so you don’t have to repeat it on every page.',
          'The cookie expires after the clearance period set by Cloudflare’s security settings. You can see its expiry in your browser’s site data if the cookie is present.'
        ],
        link: { href: 'https://developers.cloudflare.com/fundamentals/reference/policies-compliances/cloudflare-cookies/', label: 'Cloudflare’s cookie reference' }
      },
      {
        id: 'choices', heading: 'Your browser settings',
        paragraphs: [
          'We don’t place advertising cookies on this site. When you follow a link to WhatsApp or another service, that service controls its own cookies.',
          'You can block or remove cookies and local storage in your browser’s privacy settings. This may bring back security checks or return Ask to its starting position.'
        ],
        link: { href: '/privacy/#assistant', label: 'What happens to chat messages' }
      }
    ]
  },
  {
    slug: 'security',
    label: 'Security',
    title: 'Security',
    updated: '2026-12-22',
    description: 'How to report a security issue to ctrldone privately, what to include in your email and which details to leave out.',
    lead: 'If you see someone else’s details or find a page that exposes private information, stop there. A short email is enough to flag it.',
    action: 'Report a security issue',
    subject: 'Security report',
    sections: [
      {
        id: 'report', heading: 'What to send',
        paragraphs: [
          'Include the page address, the approximate time and time zone, what you expected and what you saw. A few steps that led to the issue will help us check it.',
          'Remove private details and tokens from the address. If a screenshot helps, cover names, messages and account details first. For sensitive evidence, ask us to arrange a way to share it before attaching anything.'
        ]
      },
      {
        id: 'limits', heading: 'Where to stop',
        paragraphs: [
          'Please don’t download records, change data, test other people’s accounts or interrupt a service. Keep the details private while we investigate. This reporting channel doesn’t grant permission to test our systems or our clients’ systems.',
          'For a commissioned security review, the systems, dates and permitted tests need to be agreed in writing with the owner first.'
        ]
      }
    ]
  }
];
