/* All public copy lives here so it can be edited without touching page logic. */
(function (TA) {
  'use strict';

  TA.content = {
    brand: { name: 'Tech Assist', tagline: 'Report • Track • Resolve', slogan: 'Your IT support, our priority.' },
    contact: { email: 'hello@techassist.example' }, // replace with your real address
    currency: 'GH₵',

    nav: [
      ['platform', 'Platform'],
      ['solutions', 'Solutions'],
      ['pulse', 'Pulse'],
      ['knowledge', 'Knowledge'],
      ['pricing', 'Pricing'],
      ['about', 'About'],
      ['contact', 'Contact'],
    ],

    pillars: [
      [
        '◷',
        'Report',
        'Raise a request in seconds from the web, email or chat, with the context technicians need first time.',
      ],
      [
        '◎',
        'Track',
        'Follow every request from submission to resolution with live status, owners and service deadlines.',
      ],
      [
        '✓',
        'Resolve',
        'Route work to the right person automatically, learn from every fix and prevent the next problem.',
      ],
    ],

    capabilities: [
      [
        '▤',
        'Intelligent service desk',
        'One queue for every request, with priorities, categories, ownership and a full conversation history.',
      ],
      [
        '⏱',
        'Service-level automation',
        'Deadlines are set by priority, overdue work is escalated automatically and the right people are alerted.',
      ],
      [
        '✧',
        'Guided assistant',
        'First-step troubleshooting that helps people fix simple problems and tells them when to escalate.',
      ],
      ['▣', 'Asset intelligence', 'Know every device, its health, warranty and next service before something fails.'],
      [
        '◈',
        'Security by design',
        'Private organisation workspaces, role-based access and database-level isolation between customers.',
      ],
      [
        '▥',
        'Operational analytics',
        'Resolution rates, service breaches and request trends your leadership can act on.',
      ],
      [
        '⌁',
        'Open intake',
        'Turn email, WhatsApp and chat messages into tracked requests through a simple secure endpoint.',
      ],
      [
        '◉',
        'Organisation communication',
        'Publish announcements and send targeted notifications without leaving the platform.',
      ],
    ],

    services: [
      ['⌘', 'IT support', 'Troubleshooting, setup and day-to-day technical assistance.'],
      ['▣', 'Computer repairs', 'Laptop and desktop diagnostics, repairs and upgrades.'],
      ['▧', 'Phone repairs', 'Mobile diagnostics, software and hardware support.'],
      ['⌁', 'Networking', 'Wi-Fi, routers, connectivity and network configuration.'],
      ['⚙', 'Software services', 'Installation, configuration, updates and licensing guidance.'],
      ['◈', 'Cybersecurity', 'Security reviews, account protection and incident guidance.'],
      ['⌗', 'Web design & development', 'Websites and web applications designed, built and maintained.'],
      ['✎', 'Graphic design', 'Brand assets, visual content and design support.'],
      ['↗', 'Digital marketing', 'Campaigns, analytics and online visibility.'],
      ['▤', 'Online training', 'Practical technology and digital skills training for teams.'],
    ],

    principles: [
      ['Clarity first', 'Technology should be understandable. Every screen shows people what happens next.'],
      ['Speed with care', 'Fast response matters, but never at the cost of fixing things safely and properly.'],
      [
        'Secure by default',
        'Customer data is isolated, access is role-based and privileged keys never reach the browser.',
      ],
      ['People at the centre', 'Behind every ticket is someone trying to get their work done. We build for them.'],
    ],

    roadmap: [
      [
        'Now',
        ['Service desk and live tracking', 'Assets and maintenance', 'Guided assistant', 'Team roles and analytics'],
      ],
      [
        'Next',
        ['Chat integrations such as Slack and Teams', 'Predictive maintenance signals', 'Automation rules builder'],
      ],
      ['Later', ['Technician marketplace', 'Corporate digital skills academy', 'Advanced reporting packs']],
    ],

    // Placeholder prices: edit before launch.
    plans: [
      {
        id: 'free',
        name: 'Starter',
        price: '0',
        unit: 'forever',
        note: 'For small teams getting organised.',
        features: ['Report and track requests', 'Knowledge hub', 'Team roles', 'Basic reports'],
        cta: ['Start free', '#/signup'],
      },
      {
        id: 'business',
        name: 'Business',
        price: '450',
        unit: 'per month',
        note: 'For organisations that run on technology.',
        featured: true,
        features: [
          'Everything in Starter',
          'Guided assistant',
          'Assets and maintenance',
          'Email and chat intake',
          'Advanced analytics',
        ],
        cta: ['Choose Business', '#/signup'],
      },
      {
        id: 'enterprise',
        name: 'Enterprise',
        price: 'Custom',
        unit: '',
        note: 'For multi-site and regulated teams.',
        features: ['Everything in Business', 'Maintenance contracts', 'Corporate training', 'Priority onboarding'],
        cta: ['Talk to us', '#/contact'],
      },
    ],

    faq: [
      [
        'Can I try Tech Assist without paying?',
        'Yes. The Starter plan is free and includes request reporting, tracking and the knowledge hub.',
      ],
      [
        'How is our data separated from other customers?',
        'Each organisation has its own private workspace and the database enforces that separation, not just the interface.',
      ],
      [
        'Can technicians and employees see the same things?',
        'No. Employees see their own requests. IT support and administrators see the whole organisation according to their role.',
      ],
      [
        'Does the assistant replace our IT team?',
        'No. It helps with simple first steps and tells people when to raise a request. Your technicians stay in charge.',
      ],
      [
        'Can we get requests in from email or WhatsApp?',
        'Yes, on the Business plan, using the secure intake endpoint described in the setup guide.',
      ],
    ],

    guides: [
      {
        slug: 'slow-wifi',
        title: 'Improve a slow Wi-Fi connection',
        category: 'Networking',
        summary: 'Quick, safe checks before you raise a request.',
        steps: [
          'Test another device on the same network to see whether the problem is one device or the whole network.',
          'Move closer to the access point and away from thick walls and microwaves.',
          'Restart the router only if you are authorised to do so.',
          'Note the exact error message, the time and the location, then raise a request if it continues.',
        ],
        escalate:
          'Escalate if several people are affected or the connection drops repeatedly. Do not reset business network equipment without IT approval.',
      },
      {
        slug: 'slow-computer',
        title: 'Troubleshoot a slow computer',
        category: 'Maintenance',
        summary: 'Clear the common causes of sluggish performance.',
        steps: [
          'Restart the computer. A full restart clears many temporary faults.',
          'Close applications and browser tabs you are not using.',
          'Check that free storage is above about 15 percent.',
          'Install approved system updates, then restart again.',
        ],
        escalate: 'Escalate if it is still slow after a restart and updates. Avoid downloading unknown clean-up tools.',
      },
      {
        slug: 'phishing',
        title: 'Recognise phishing messages',
        category: 'Cybersecurity',
        summary: 'Spot suspicious emails and messages before they cause harm.',
        steps: [
          'Check the sender address carefully, not just the display name.',
          'Hover over links to inspect them before clicking.',
          'Be cautious of urgent requests for payment, passwords or codes.',
          'Report the message to IT instead of forwarding it to colleagues.',
        ],
        escalate: 'If you clicked a link or entered a password, report it immediately and change that password.',
      },
      {
        slug: 'printer-offline',
        title: 'Fix a printer that appears offline',
        category: 'Hardware',
        summary: 'Get printing again with a few simple checks.',
        steps: [
          'Confirm the printer is powered on and connected to the network.',
          'Make sure the correct printer is selected on your computer.',
          'Cancel any stuck print jobs and try again.',
          'Restart the printer and your computer if the problem remains.',
        ],
        escalate: 'Escalate if the printer is shared and nobody can print, so IT can check the shared settings.',
      },
      {
        slug: 'protect-accounts',
        title: 'Protect your accounts',
        category: 'Security',
        summary: 'Everyday habits that stop most account takeovers.',
        steps: [
          'Use a different password for every account and store them in a password manager.',
          'Turn on multi-factor authentication wherever it is offered.',
          'Never share verification codes with anyone.',
          'Sign out of shared computers and review account activity regularly.',
        ],
        escalate:
          'If you suspect someone else has access to an account, report it and reset the password straight away.',
      },
      {
        slug: 'good-support-request',
        title: 'Write a request that gets fixed faster',
        category: 'Service desk',
        summary: 'The details that help technicians solve problems first time.',
        steps: [
          'Say which device and application are affected.',
          'Copy the exact error message or take a screenshot.',
          'Explain when it started and what changed beforehand.',
          'List what you have already tried.',
        ],
        escalate: 'Mark a request as high priority only when work has stopped or security is at risk.',
      },
    ],

    pulse: [
      {
        slug: 'phishing-is-getting-convincing',
        tag: 'Security briefing',
        minutes: 3,
        title: 'Phishing is getting more convincing',
        summary: 'Why a polished message is no longer a sign of a safe one.',
        body: [
          'Attackers now write clean, well-formatted messages that mimic real colleagues and suppliers. Spelling mistakes are no longer a reliable warning sign.',
          'The better defence is process: verify unexpected payment or password requests through a second channel, and make reporting suspicious messages easy and blame-free.',
        ],
      },
      {
        slug: 'patch-on-schedule',
        tag: 'Operations',
        minutes: 3,
        title: 'Patch on a schedule, not in a panic',
        summary: 'Regular, boring updates beat emergency fixes.',
        body: [
          'Most successful attacks use weaknesses that already have a fix. Organisations that update on a predictable rhythm have fewer emergencies and less downtime.',
          'Track device age, warranty and update status in one place so maintenance is planned rather than discovered when something breaks.',
        ],
      },
      {
        slug: 'passkeys-and-passwords',
        tag: 'Identity',
        minutes: 4,
        title: 'Passkeys and the future of signing in',
        summary: 'What replacing passwords means for everyday teams.',
        body: [
          'Passkeys replace typed passwords with cryptographic keys tied to a device, which makes phishing far harder.',
          'Adoption will be gradual. Until then, a password manager and multi-factor authentication are the practical baseline.',
        ],
      },
      {
        slug: 'the-3-2-1-backup-rule',
        tag: 'Resilience',
        minutes: 3,
        title: 'The 3-2-1 backup rule',
        summary: 'A simple habit that turns disasters into inconveniences.',
        body: [
          'Keep three copies of important data, on two different types of storage, with one copy somewhere else entirely.',
          'Test restoring from backups regularly. A backup you have never restored is only a hope.',
        ],
      },
    ],

    legal: {
      draftNotice: 'Draft text for development. Have it reviewed by a qualified lawyer before launch.',
      privacy: [
        [
          'What we collect',
          'Account details you provide, the requests and files you submit, and basic usage information needed to run the service.',
        ],
        [
          'How we use it',
          'To provide and secure the service, support your organisation and improve the product. We do not sell personal data.',
        ],
        ['Security', 'Organisation data is isolated, access is role-based and connections are encrypted.'],
        ['Your choices', 'You can ask us to access, correct or delete your information by contacting us.'],
      ],
      terms: [
        [
          'Using the service',
          'Use Tech Assist responsibly, keep your credentials safe and do not attempt to access another organisation’s data.',
        ],
        [
          'Your content',
          'You own the requests and files you submit. You allow us to process them to provide the service.',
        ],
        ['Availability', 'We work to keep the service available but cannot guarantee uninterrupted access.'],
        ['Changes', 'We may update these terms and will tell you about material changes.'],
      ],
    },
  };
})((window.TA = window.TA || {}));
