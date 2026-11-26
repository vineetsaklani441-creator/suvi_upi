import { RedFlagQuizItem, ScamGuide } from '../types/upi';

export const SAFETY_TIPS: { title: string; body: string; tag: string }[] = [
  {
    title: 'Never enter your UPI PIN to receive money',
    body: 'A UPI PIN is only used to authorize money leaving your bank account. Refunds, cashbacks, and prizes never require entering a PIN.',
    tag: 'PIN Safety',
  },
  {
    title: 'A QR code does not send money to you',
    body: 'Scanning a QR code in any UPI app is always for paying out. Never scan a QR code sent by a stranger claiming to transfer funds.',
    tag: 'QR Safety',
  },
  {
    title: 'Verify refund requests through official apps',
    body: 'Always check your order history directly inside the merchant app instead of trusting helpline numbers found in search results or SMS.',
    tag: 'Refund Verification',
  },
  {
    title: 'Decline unexpected UPI collect requests',
    body: 'Scammers add misleading descriptions like "Cashback Approved" to collect requests. Approving them debits your account.',
    tag: 'Collect Requests',
  },
  {
    title: 'Never install screen-sharing apps for payment support',
    body: 'Remote-access tools allow callers to see OTPs, banking alerts, and payment screens in real time.',
    tag: 'Remote Access',
  },
];

export const SCAM_GUIDES: ScamGuide[] = [
  {
    id: 'qr-scams',
    title: 'QR-Code Scams',
    category: 'Payment Mechanics',
    severityHint: 'Very Common',
    shortSummary:
      'Fraudsters send a QR code claiming you must scan it and enter your PIN to receive a payment or refund.',
    howItWorks:
      'A stranger—often posing as an online marketplace buyer or delivery agent—sends a QR image over WhatsApp. They ask you to scan it and enter your UPI PIN to "accept" money. Because UPI QR codes initiate outgoing payments, scanning and authenticating debits your account.',
    warningSigns: [
      'Someone asks you to scan a QR code in order to receive money.',
      'The QR image arrives via chat with an exact amount pre-filled.',
      'The caller stays on the line rushing you through the PIN screen.',
    ],
    whatScammersSay: [
      '"Scan this QR and enter your PIN, the buyer amount will be credited to your account."',
      '"First scan ₹10 to test, then I will send the full ₹15,000."',
    ],
    whatNeverToDo: [
      'Never scan a QR code when you are expecting to receive funds.',
      'Never enter your UPI PIN to "credit" money.',
    ],
    howToVerifySafely: [
      'To receive UPI money, you only share your UPI ID or display your own static QR code—no scanning or PIN is ever needed.',
    ],
    ifAlreadyPaid: [
      'Stop any further transfers immediately and note the UPI Transaction ID (UTR).',
      'Report immediately via India’s Cyber Fraud Helpline 1930 and your bank/UPI app.',
    ],
  },
  {
    id: 'fake-refunds',
    title: 'Fake Refund & Cashback Scams',
    category: 'Social Engineering',
    severityHint: 'High Frequency',
    shortSummary:
      'Scammers pose as merchant support or reward desks promising instant refunds if you approve a request or pay a small fee.',
    howItWorks:
      'After searching online for a customer care number or receiving an unsolicited cashback message, a caller offers to process a refund. They send a collect request or ask you to pay a "verification rupee" that actually triggers a high-value debit.',
    warningSigns: [
      'Support numbers found via unverified social posts or ad listings.',
      'Asking you to pay a token amount or approve a request to unlock a refund.',
      'Handle names containing words like refund.desk or cashback.verify.',
    ],
    whatScammersSay: [
      '"Your ₹4,200 refund is stuck. Approve this request in your UPI app to release it."',
      '"Tap Pay and enter your PIN; the system will reverse it and credit ₹4,200."',
    ],
    whatNeverToDo: [
      'Never approve a payment request to receive a refund or prize.',
      'Do not call helpline numbers from random blog comments or unverified search ads.',
    ],
    howToVerifySafely: [
      'Open the official merchant app (e.g., airline, shopping, or food app) and check the Orders/Help section directly.',
    ],
    ifAlreadyPaid: [
      'Take screenshots of the chat, caller number, and UPI reference number.',
      'Call 1930 and alert your bank’s fraud desk immediately.',
    ],
  },
  {
    id: 'collect-requests',
    title: 'UPI Collect Request Traps',
    category: 'Payment Mechanics',
    severityHint: 'Common',
    shortSummary:
      'Unexpected collect requests disguised with misleading remarks like "Prize Won" or "Salary Credit".',
    howItWorks:
      'Anyone who knows your UPI ID can send a collect request. Scammers write tempting remarks in the note field hoping you tap Approve and enter your PIN without noticing it is an outgoing payment.',
    warningSigns: [
      'A collect notification pops up that you did not initiate.',
      'The remark text says "Credit", "Refund", or "Reward Approved".',
    ],
    whatScammersSay: [
      '"I have sent the payment notification—just open your app and click Approve."',
    ],
    whatNeverToDo: [
      'Never approve an unexpected collect request, even for ₹1.',
    ],
    howToVerifySafely: [
      'Read the screen wording carefully: if it asks for your UPI PIN, money is leaving your account. Decline and block the sender.',
    ],
    ifAlreadyPaid: [
      'Decline any remaining requests, note the UTR number, and report to 1930 and your bank.',
    ],
  },
  {
    id: 'impersonation',
    title: 'Authority & KYC Impersonation',
    category: 'Impersonation',
    severityHint: 'High Impact',
    shortSummary:
      'Callers pretend to be bank officials, electricity boards, or courier companies threatening immediate disconnection or account freeze.',
    howItWorks:
      'Fraudsters send an urgent SMS or call claiming your bank KYC is expired or electricity will be cut tonight. They redirect you to pay via a personal UPI ID or click a phishing link.',
    warningSigns: [
      'Threats of account suspension or utility cut-off within hours.',
      'Asking you to transfer money to a personal UPI handle for "bill update".',
    ],
    whatScammersSay: [
      '"Your power connection will be disconnected at 9 PM unless you update via this link."',
      '"Your bank account is suspended—complete urgent verification now."',
    ],
    whatNeverToDo: [
      'Do not click shortened payment links in unsolicited SMS messages.',
      'Never pay utility bills to personal UPI handles.',
    ],
    howToVerifySafely: [
      'Check your bill status inside your official utility portal or bank app using the helpline printed on your debit card.',
    ],
    ifAlreadyPaid: [
      'Report immediately to 1930, cybercrime.gov.in, and your bank.',
    ],
  },
  {
    id: 'remote-access',
    title: 'Remote-Access & Screen-Sharing Scams',
    category: 'Device Takeover',
    severityHint: 'Critical Risk',
    shortSummary:
      'Callers convince victims to install AnyDesk, TeamViewer, or QuickSupport so they can watch OTPs and UPI screens.',
    howItWorks:
      'Pretending to help fix a failed transaction or KYC error, the scammer asks you to install a remote support app and share the 9-digit session code. Once connected, they view SMS OTPs and instruct or execute transfers.',
    warningSigns: [
      'Any caller asking you to download a remote-desktop or screen-sharing app.',
      'Asking you to turn on screen sharing during a video call while opening banking apps.',
    ],
    whatScammersSay: [
      '"Download QuickSupport so our technical team can verify your account automatically."',
    ],
    whatNeverToDo: [
      'Never install remote-access apps at the request of an unverified caller.',
      'Never open your banking or UPI app while screen sharing is active.',
    ],
    howToVerifySafely: [
      'Legitimate banks and UPI apps never ask for remote access to your phone.',
    ],
    ifAlreadyPaid: [
      'Turn off mobile data/Wi-Fi, uninstall the remote app immediately, change banking passwords from another device, and call 1930.',
    ],
  },
  {
    id: 'otp-scams',
    title: 'OTP & Credential Phishing',
    category: 'Credential Theft',
    severityHint: 'Common',
    shortSummary:
      'Callers trick users into reading out SMS OTPs, UPI registration codes, or card CVVs.',
    howItWorks:
      'Scammers claim an OTP is needed to "cancel a wrong order" or "claim loyalty points". In reality, the OTP authorizes a card transaction, wallet login, or UPI SIM binding.',
    warningSigns: [
      'Requests to read back a 4- or 6-digit SMS verification code.',
      'Requests to forward an SMS message to another phone number.',
    ],
    whatScammersSay: [
      '"Tell me the 6-digit code you just received to cancel your credit card charge."',
    ],
    whatNeverToDo: [
      'Never share any OTP, PIN, CVV, or SIM-binding SMS with anyone.',
    ],
    howToVerifySafely: [
      'Read the full SMS text—banking OTP messages explicitly state what action the code authorizes.',
    ],
    ifAlreadyPaid: [
      'Freeze cards or UPI access via your bank helpline immediately and dial 1930.',
    ],
  },
  {
    id: 'investment-scams',
    title: 'Guaranteed Investment & Crypto Scams',
    category: 'Financial Lures',
    severityHint: 'High Loss',
    shortSummary:
      'Messaging groups promise unrealistic daily returns if you deposit funds to rotating personal UPI IDs.',
    howItWorks:
      'Victims are added to Telegram or WhatsApp groups showing fabricated profit screenshots. Early small payouts build trust before demanding large deposits that can never be withdrawn.',
    warningSigns: [
      'Promises of guaranteed 20%–100% weekly returns.',
      'Instructions to send investment capital to unrelated personal or shell UPI IDs.',
    ],
    whatScammersSay: [
      '"Deposit ₹25,000 today and withdraw ₹42,000 guaranteed tomorrow."',
      '"Pay a 15% tax/unlock fee first to release your profits."',
    ],
    whatNeverToDo: [
      'Never send money to personal UPI IDs for stock, trading, or crypto schemes.',
      'Never pay additional "unlock fees" to withdraw trapped balances.',
    ],
    howToVerifySafely: [
      'Verify whether any investment entity is registered with SEBI and uses official regulated payment gateways.',
    ],
    ifAlreadyPaid: [
      'Stop sending further "withdrawal fees" immediately, preserve chat logs, and report on cybercrime.gov.in and 1930.',
    ],
  },
  {
    id: 'fake-support',
    title: 'Fake Customer Support Helplines',
    category: 'Impersonation',
    severityHint: 'Common',
    shortSummary:
      'Search engine results or social media replies list fraudulent helpline numbers for banks, wallets, or airlines.',
    howItWorks:
      'When a user searches online for a customer care number after a failed payment, they reach a scammer’s mobile number disguised as support. The caller asks for UPI details or sends a collect link.',
    warningSigns: [
      'A personal 10-digit mobile number claiming to be an official corporate helpline.',
      'Customer care asking you to initiate a test transfer.',
    ],
    whatScammersSay: [
      '"I am calling from the merchant grievance desk. Open your UPI app so I can reverse your failed charge."',
    ],
    whatNeverToDo: [
      'Never trust phone numbers found on unverified blogs or social media comments.',
    ],
    howToVerifySafely: [
      'Use only the Help/Support menu inside the official mobile app or the verified domain website.',
    ],
    ifAlreadyPaid: [
      'Block the number, report the listing, and file a financial fraud report via 1930.',
    ],
  },
  {
    id: 'job-scams',
    title: 'Prepaid Task & Fake Job Scams',
    category: 'Financial Lures',
    severityHint: 'Growing Trend',
    shortSummary:
      'Part-time "like/review" task offers pay small amounts first, then demand prepaid deposits for higher tasks.',
    howItWorks:
      'After offering easy work-from-home income via WhatsApp, scammers pay ₹150–₹300 initially to gain confidence. They then require prepaid "merchant tasks" starting at ₹5,000 and escalate demands when you try to recover your deposit.',
    warningSigns: [
      'Unsolicited job offers over messaging apps requiring no interview.',
      'Asking you to pay money to unlock higher-paying tasks or commissions.',
    ],
    whatScammersSay: [
      '"Complete this ₹10,000 VIP merchant task to unlock your ₹14,500 payout."',
    ],
    whatNeverToDo: [
      'Never pay upfront deposits or task fees to earn wages.',
    ],
    howToVerifySafely: [
      'Verify job postings on official corporate career pages—real employers pay you, not the reverse.',
    ],
    ifAlreadyPaid: [
      'Do not send additional money to "recover" earlier task deposits. Report on 1930 and cybercrime.gov.in.',
    ],
  },
  {
    id: 'digital-arrest',
    title: 'Digital Arrest & Intimidation Scams',
    category: 'Impersonation',
    severityHint: 'Critical Risk',
    shortSummary:
      'Callers impersonating police, customs, or cyber agencies claim a parcel or bank account is linked to a crime and demand "clearance" transfers.',
    howItWorks:
      'Scammers place video calls wearing fake uniforms and warn victims they are under "digital arrest" and cannot hang up or tell family. They demand instant transfers to "RBI verification" or "escrow" accounts to avoid arrest.',
    warningSigns: [
      'Video calls from self-proclaimed police, CBI, TRAI, or customs officers.',
      'Instructions not to disconnect the call or speak with family members.',
      'Demands for bail, clearance, or verification transfers via UPI/bank transfer.',
    ],
    whatScammersSay: [
      '"Your Aadhaar is linked to an illegal parcel. Stay on video call and transfer ₹50,000 for RBI verification."',
    ],
    whatNeverToDo: [
      'Never transfer money for "legal clearance" or "verification" over a phone/video call.',
      'Do not stay isolated on the call out of fear.',
    ],
    howToVerifySafely: [
      'Indian law enforcement does not conduct "digital arrests" over Skype/WhatsApp or ask for UPI clearance payments. Disconnect and consult family or your local police station.',
    ],
    ifAlreadyPaid: [
      'End the call immediately, inform a trusted family member, call 1930, and report at cybercrime.gov.in.',
    ],
  },
];

export const RED_FLAG_QUIZ: RedFlagQuizItem[] = [
  {
    id: 'quiz_1',
    scenarioTitle: 'Marketplace Buyer QR',
    messagePrompt:
      'You list a study table for ₹4,500. A buyer calls and says: "I am sending ₹4,500 now—just scan this QR code and enter your UPI PIN so the money enters your bank."',
    options: [
      {
        id: 'a',
        label: 'Scan the QR code because the buyer is paying me',
        isCorrect: false,
        feedback:
          'Unsafe. Scanning a QR code and entering your UPI PIN sends ₹4,500 out of your account instead of receiving it.',
      },
      {
        id: 'b',
        label: 'Refuse to scan the QR code and never enter a PIN to receive money',
        isCorrect: true,
        feedback:
          'Correct. You never scan a QR code or enter your UPI PIN to receive an incoming payment.',
      },
    ],
  },
  {
    id: 'quiz_2',
    scenarioTitle: 'Urgent Bank KYC SMS',
    messagePrompt:
      'An SMS says: "Your bank KYC expires in 2 hours. Call 98XXXX1122 immediately or account will freeze." On the call, they ask you to install AnyDesk to verify.',
    options: [
      {
        id: 'a',
        label: 'Hang up, do not install AnyDesk, and check your official bank app',
        isCorrect: true,
        feedback:
          'Correct. Genuine banks never use personal mobile numbers, urgent 2-hour threats, or remote-access apps.',
      },
      {
        id: 'b',
        label: 'Install AnyDesk briefly so the agent can complete KYC',
        isCorrect: false,
        feedback:
          'Unsafe. Remote-access apps let scammers view your OTPs, balances, and payment approvals.',
      },
    ],
  },
  {
    id: 'quiz_3',
    scenarioTitle: 'Unexpected Cashback Collect Request',
    messagePrompt:
      'You receive a UPI collect notification for ₹2,999 with the remark "Diwali Cashback Approved — Enter PIN to Claim".',
    options: [
      {
        id: 'a',
        label: 'Decline the collect request immediately',
        isCorrect: true,
        feedback:
          'Correct. Collect requests always debit your account regardless of promising remarks like "Cashback Approved".',
      },
      {
        id: 'b',
        label: 'Enter PIN to claim the cashback before it expires',
        isCorrect: false,
        feedback:
          'Unsafe. Entering your PIN on a collect request authorizes ₹2,999 to be deducted from your bank account.',
      },
    ],
  },
];
