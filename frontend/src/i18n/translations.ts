import { AppLanguage } from '../types';

export interface TutorialStepTranslation {
  title: string;
  description: string;
  voiceText: string;
  highlightTip: string;
}

export interface TranslationDictionary {
  common: {
    appName: string;
    appTagline: string;
    backToHome: string;
    back: string;
    cancel: string;
    confirm: string;
    retry: string;
    loading: string;
    save: string;
    delete: string;
    edit: string;
    personal: string;
    business: string;
    english: string;
    telugu: string;
    logout: string;
    demoModeBanner: string;
    simulatedMvpNotice: string;
    listenInstructions: string;
    speaking: string;
    stopVoice: string;
    voiceInputSoon: string;
  };
  welcome: {
    title: string;
    subtitle: string;
    description: string;
    selectLanguage: string;
    newUserTitle: string;
    newUserSubtitle: string;
    existingUserTitle: string;
    existingUserSubtitle: string;
    demoPreviewButton: string;
    demoPreviewHint: string;
    voiceInstructions: string;
  };
  auth: {
    loginTitle: string;
    loginSubtitle: string;
    mobileLabel: string;
    mobilePlaceholder: string;
    pinLabel: string;
    pinPlaceholder: string;
    loginButton: string;
    verifyingLogin: string;
    loginSuccessTitle: string;
    loginSuccessMessage: string;
    loginSuccessSpeech: string;
    newUserLinkPrefix: string;
    newUserLinkAction: string;
    registerTitle: string;
    registerSubtitle: string;
    fullNameLabel: string;
    fullNamePlaceholder: string;
    createPinLabel: string;
    createPinPlaceholder: string;
    confirmPinLabel: string;
    confirmPinPlaceholder: string;
    initialAccountSectionTitle: string;
    initialAccountSectionHint: string;
    accountNameLabel: string;
    accountNamePlaceholder: string;
    accountTypeLabel: string;
    simulatedAccNumberLabel: string;
    simulatedAccNumberPlaceholder: string;
    generateDemoAccountBtn: string;
    mockUpiLabel: string;
    mockUpiPlaceholder: string;
    registerButton: string;
    creatingAccount: string;
    registerSuccessTitle: string;
    registerSuccessMessage: string;
    registerSuccessSpeech: string;
    continueToTutorial: string;
    existingUserLinkPrefix: string;
    existingUserLinkAction: string;
    loginVoicePrompt: string;
    registerVoicePrompt: string;
    showLabel: string;
    hideLabel: string;
  };
  validation: {
    fullNameRequired: string;
    fullNameMin: string;
    fullNameMax: string;
    mobileRequired: string;
    mobileDigits: string;
    mobileInvalidIndian: string;
    pinRequired: string;
    pinInvalid: string;
    confirmPinRequired: string;
    pinMismatch: string;
    accountNameRequired: string;
    simulatedAccRequired: string;
    invalidAmount: string;
    invalidEmail: string;
    invalidUpi: string;
  };
  tutorial: {
    screenTitle: string;
    stepPrefix: string;
    of: string;
    previous: string;
    next: string;
    skipTutorial: string;
    replayVoice: string;
    finish: string;
    steps: TutorialStepTranslation[];
  };
  home: {
    welcomePrefix: string;
    guestName: string;
    activeAccountPrefix: string;
    noAccountSelected: string;
    scanQrTitle: string;
    scanQrSubtitle: string;
    sendMoneyTitle: string;
    sendMoneySubtitle: string;
    checkBalanceTitle: string;
    checkBalanceSubtitle: string;
    historyTitle: string;
    historySubtitle: string;
    businessSummaryTitle: string;
    businessSummarySubtitle: string;
    helpTitle: string;
    helpSubtitle: string;
    guidanceTitle: string;
    guidanceSubtitle: string;
    manageAccountsTitle: string;
    manageAccountsSubtitle: string;
    voiceGuideButton: string;
    homeVoiceSummary: string;
  };
  accounts: {
    screenTitle: string;
    subtitle: string;
    pendingBackendBanner: string;
    activeBadge: string;
    selectButton: string;
    removeButton: string;
    addAccountTitle: string;
    addAccountButton: string;
    confirmRemoveTitle: string;
    confirmRemoveMessage: string;
    emptyList: string;
    voiceSummaryPrefix: string;
    readAccountsAloud: string;
  };
  balance: {
    screenTitle: string;
    subtitle: string;
    accountBalanceLabel: string;
    hiddenValue: string;
    unavailableValue: string;
    revealButton: string;
    hideButton: string;
    pendingMessage: string;
    demoOrAuthMessage: string;
    checkingMessage: string;
    voicePending: string;
  };
  sendMoney: {
    screenTitle: string;
    backendLimitNote: string;
    recipientMethodLabel: string;
    methodContacts: string;
    methodMobile: string;
    methodUpi: string;
    methodEmail: string;
    pickFromContactsBtn: string;
    contactsDeniedError: string;
    contactsUnavailableWeb: string;
    contactsEmpty: string;
    chooseContactTitle: string;
    selectedRecipientLabel: string;
    mobileInputLabel: string;
    mobileInputPlaceholder: string;
    upiInputLabel: string;
    upiInputPlaceholder: string;
    emailInputLabel: string;
    emailInputPlaceholder: string;
    amountLabel: string;
    amountPlaceholder: string;
    noteLabel: string;
    notePlaceholder: string;
    reviewButton: string;
    reviewCardTitle: string;
    recipientSummaryLabel: string;
    amountSummaryLabel: string;
    noteSummaryLabel: string;
    defaultNote: string;
    pinConfirmLabel: string;
    pinPendingNote: string;
    readDetailsAloud: string;
    confirmAndPayButton: string;
    editDetailsButton: string;
    viewHistoryButton: string;
    processingMessage: string;
    demoBlockedError: string;
    recipientEmailRequiredForBackend: string;
    voiceFieldPrompt: string;
  };
  history: {
    screenTitle: string;
    demoNotice: string;
    emptyState: string;
    sentBadge: string;
    receivedBadge: string;
    fromLabel: string;
    toLabel: string;
    noteLabel: string;
    dateLabel: string;
    statusLabel: string;
    referenceLabel: string;
    refreshButton: string;
    detailTitle: string;
    speakSummaryButton: string;
    closeDetailButton: string;
    tapToInspectHint: string;
  };
  business: {
    screenTitle: string;
    subtitle: string;
    demoNotice: string;
    notBusinessNotice: string;
    scopeBadge: string;
    allTimeIncome: string;
    allTimeExpenses: string;
    currentBalance: string;
    txnsSuffix: string;
    allTimeFootnote: string;
    refreshButton: string;
    readSummaryAloud: string;
  };
  qr: {
    screenTitle: string;
    description: string;
    contractTitle: string;
    step1: string;
    step2: string;
    step3: string;
    step4: string;
    goToSendMoney: string;
    readInstructionsAloud: string;
  };
  help: {
    screenTitle: string;
    welcomeMessage: string;
    inputPlaceholder: string;
    sendQuestionButton: string;
    micInputButton: string;
    micPendingNotice: string;
    quickPromptsTitle: string;
    openTutorialButton: string;
    speakLastAnswer: string;
    quickTopics: Array<{ id: string; question: string; answer: string }>;
  };
  voice: {
    screenTitle: string;
    subtitle: string;
    targetsTitle: string;
    targetsHint: string;
    helpTitle: string;
    helpBody: string;
    speakCommandsButton: string;
  };
  profile: {
    screenTitle: string;
    demoProfileLabel: string;
    authProfileLabel: string;
    demoNotice: string;
    mobileLabel: string;
    emailLabel: string;
    activeAccountLabel: string;
    manageAccountsButton: string;
    replayTutorialButton: string;
    refreshButton: string;
    readProfileAloud: string;
  };
  settings: {
    screenTitle: string;
    languageLabel: string;
    backendConfigLabel: string;
    configuredPrefix: string;
    notConfigured: string;
    openHelpButton: string;
    openTutorialButton: string;
    readSettingsAloud: string;
  };
  navigation: {
    login: string;
    register: string;
    home: string;
    tutorial: string;
    balance: string;
    sendMoney: string;
    history: string;
    scanQr: string;
    businessSummary: string;
    manageAccounts: string;
    help: string;
    profile: string;
    settings: string;
    voiceAssistant: string;
  };
}

export const TRANSLATIONS: Record<AppLanguage, TranslationDictionary> = {
  en: {
    common: {
      appName: 'SwarPay',
      appTagline: 'Voice-First UPI Payment Assistant',
      backToHome: 'Back to Home',
      back: 'Back',
      cancel: 'Cancel',
      confirm: 'Confirm',
      retry: 'Retry',
      loading: 'Please wait...',
      save: 'Save',
      delete: 'Remove',
      edit: 'Edit',
      personal: 'Personal',
      business: 'Business',
      english: 'English',
      telugu: 'తెలుగు',
      logout: 'Logout',
      demoModeBanner:
        'Demo UI Preview Mode (Not authenticated with backend). Placeholder flows are active without fake data.',
      simulatedMvpNotice:
        'Simulated Academic MVP – No real bank credentials or real money transfers.',
      listenInstructions: 'Listen to Instructions',
      speaking: 'Speaking...',
      stopVoice: 'Stop Voice',
      voiceInputSoon:
        'Live Telugu speech recognition will be connected by Member 3 (BHASHINI). You can type using your keyboard now.',
    },
    welcome: {
      title: 'Welcome to SwarPay',
      subtitle: 'Voice-First Digital Payments in Telugu & English',
      description:
        'Simple, safe, voice-guided digital payments designed for everyone. Choose your language and select how you want to continue.',
      selectLanguage: 'Choose Language',
      newUserTitle: 'I am a new user – Register',
      newUserSubtitle: 'Create your SwarPay account and set a secret PIN',
      existingUserTitle: 'I already have an account – Login',
      existingUserSubtitle: 'Sign in with your mobile number and PIN',
      demoPreviewButton: 'Preview App Screens (Demo Mode)',
      demoPreviewHint:
        'Backend currently uses email + password. Use Demo Preview to explore the full UI without faking authentication.',
      voiceInstructions:
        'Welcome to SwarPay. To create a new account, tap I am a new user Register. If you already have an account, tap I already have an account Login.',
    },
    auth: {
      loginTitle: 'Login with Mobile & PIN',
      loginSubtitle: 'Enter your 10-digit mobile number and your secret PIN.',
      mobileLabel: 'Mobile Number',
      mobilePlaceholder: 'Enter 10-digit mobile number',
      pinLabel: 'App PIN',
      pinPlaceholder: 'Enter 4 or 6 digit PIN',
      loginButton: 'Login',
      verifyingLogin: 'Verifying with SwarPay server...',
      loginSuccessTitle: 'Login Successful',
      loginSuccessMessage: 'You are now signed in to SwarPay.',
      loginSuccessSpeech: 'Login successful. Welcome back to SwarPay.',
      newUserLinkPrefix: 'New to SwarPay?',
      newUserLinkAction: 'Register Here',
      registerTitle: 'Create SwarPay Account',
      registerSubtitle:
        'Enter your details, set a secret PIN, and add your first simulated bank account.',
      fullNameLabel: 'Full Name',
      fullNamePlaceholder: 'Enter your full name',
      createPinLabel: 'Create App PIN',
      createPinPlaceholder: '4 or 6 numeric digits',
      confirmPinLabel: 'Confirm App PIN',
      confirmPinPlaceholder: 'Re-enter your PIN',
      initialAccountSectionTitle: 'Initial Simulated Bank Account',
      initialAccountSectionHint:
        'Bank accounts are separate from your profile. Account type belongs to each account. Do not enter real bank numbers.',
      accountNameLabel: 'Account Display Name',
      accountNamePlaceholder: 'e.g. My Savings or Kirana Shop',
      accountTypeLabel: 'Account Type',
      simulatedAccNumberLabel: 'Simulated Account Identifier',
      simulatedAccNumberPlaceholder: 'Enter 8–12 digit demo number',
      generateDemoAccountBtn: 'Generate Demo Account ID',
      mockUpiLabel: 'Mock UPI ID (Optional)',
      mockUpiPlaceholder: 'e.g. 9876543210@swarpay',
      registerButton: 'Create Account',
      creatingAccount: 'Creating your account...',
      registerSuccessTitle: 'Registration Successful',
      registerSuccessMessage:
        'Your SwarPay profile and initial simulated account are ready. Next, let us walk through a quick guided tutorial.',
      registerSuccessSpeech:
        'Registration successful. Welcome to SwarPay. Opening your guided tutorial.',
      continueToTutorial: 'Start Guided Tutorial',
      existingUserLinkPrefix: 'Already have an account?',
      existingUserLinkAction: 'Back to Login',
      loginVoicePrompt:
        'Enter your ten digit mobile number and your secret four or six digit PIN, then tap Login.',
      registerVoicePrompt:
        'Enter your full name, mobile number, and create a secret PIN. Then enter a simulated account name and choose Personal or Business.',
      showLabel: 'Show',
      hideLabel: 'Hide',
    },
    validation: {
      fullNameRequired: 'Please enter your full name.',
      fullNameMin: 'Full name must be at least 3 characters.',
      fullNameMax: 'Full name cannot exceed 50 characters.',
      mobileRequired: 'Please enter your mobile number.',
      mobileDigits: 'Mobile number must be exactly 10 digits.',
      mobileInvalidIndian: 'Enter a valid 10-digit Indian mobile number.',
      pinRequired: 'Please enter your 4 or 6 digit PIN.',
      pinInvalid: 'PIN must be 4 or 6 numeric digits.',
      confirmPinRequired: 'Please confirm your PIN.',
      pinMismatch: 'PIN and Confirm PIN do not match.',
      accountNameRequired: 'Please enter a display name for the account.',
      simulatedAccRequired:
        'Please enter or generate a simulated account identifier (at least 4 digits).',
      invalidAmount: 'Enter a valid amount greater than zero.',
      invalidEmail:
        'Current backend requires a valid receiver email address (Pending – Member 2 for mobile/UPI lookup).',
      invalidUpi: 'Enter a valid UPI ID (example: name@swarpay).',
    },
    tutorial: {
      screenTitle: 'SwarPay Guided Tutorial',
      stepPrefix: 'Step',
      of: 'of',
      previous: 'Previous',
      next: 'Next',
      skipTutorial: 'Skip Tutorial',
      replayVoice: 'Replay Voice',
      finish: 'Finish',
      steps: [
        {
          title: 'Welcome to SwarPay',
          description:
            'SwarPay helps you send money, scan QR codes, and check your account using simple screens and Telugu or English voice guidance.',
          voiceText:
            'Step 1. Welcome to SwarPay. SwarPay helps you make digital payments easily with simple screens and voice guidance.',
          highlightTip: 'Large buttons and voice help are available on every screen.',
        },
        {
          title: 'How to Scan a QR Code',
          description:
            'Tap the large Scan QR card at the top of the Home screen, point your camera at a shop QR code, verify the receiver name, and confirm with your PIN.',
          voiceText:
            'Step 2. To pay a shop, tap the large Scan QR button on Home, check the receiver name, enter the amount, and confirm with your PIN.',
          highlightTip: 'Always verify the recipient name before confirming.',
        },
        {
          title: 'How to Send Money',
          description:
            'Tap Send Money, choose a contact or enter a mobile number or UPI ID, enter the amount, listen to the readback summary, and confirm with your PIN.',
          voiceText:
            'Step 3. Tap Send Money to pay a contact, mobile number, or UPI ID. SwarPay reads out the receiver and amount before you enter your PIN.',
          highlightTip: 'SwarPay never speaks your secret PIN aloud.',
        },
        {
          title: 'How to Check Balance',
          description:
            'Your balance stays hidden by default for privacy. Open Check Balance and tap Reveal Balance to verify and view your balance safely.',
          voiceText:
            'Step 4. Your balance is kept hidden for safety. Open Check Balance and tap Reveal Balance whenever you want to see it.',
          highlightTip: 'Hidden by default so others nearby cannot see your money.',
        },
        {
          title: 'How to View Transaction History',
          description:
            'Open Transaction History to see money you sent or received. Tap any transaction to open its detailed summary and hear it spoken aloud.',
          voiceText:
            'Step 5. Open Transaction History to view past payments. Tap any payment and press Speak Summary to hear the details.',
          highlightTip: 'Green shows money received; red shows money sent.',
        },
        {
          title: 'How to Use Voice Commands',
          description:
            'Tap the Speak / Voice button on Home or any screen to give commands or listen to screen instructions in Telugu or English.',
          voiceText:
            'Step 6. Use the Voice button on any screen to listen to guidance or trigger voice navigation commands.',
          highlightTip: 'Voice commands connect directly to shared app screens.',
        },
        {
          title: 'How to Use Help and Guidance',
          description:
            'Open Help anytime to ask questions in a simple chat window, hear spoken answers, or replay this step-by-step tutorial.',
          voiceText:
            'Step 7. Open Help anytime for chat guidance with spoken answers, or open Guidance to replay this tutorial.',
          highlightTip: 'Replayable anytime from Home or Profile.',
        },
        {
          title: 'Switch Languages & Manage Accounts',
          description:
            'Use the language button at the top-right to switch between Telugu and English anytime, and use Manage Accounts to add or switch Personal and Business accounts.',
          voiceText:
            'Step 8. Switch between Telugu and English from the top bar anytime, and manage multiple Personal or Business accounts in Manage Accounts.',
          highlightTip: 'Business Summary appears automatically when a Business account is active.',
        },
      ],
    },
    home: {
      welcomePrefix: 'Welcome',
      guestName: 'SwarPay Guest',
      activeAccountPrefix: 'Active Account',
      noAccountSelected: 'No bank account selected',
      scanQrTitle: 'Scan QR & Pay',
      scanQrSubtitle: 'Point camera at any shop or person QR code',
      sendMoneyTitle: 'Send Money',
      sendMoneySubtitle: 'Contacts, Mobile or UPI',
      checkBalanceTitle: 'Check Balance',
      checkBalanceSubtitle: 'Hidden until you tap',
      historyTitle: 'Transaction History',
      historySubtitle: 'Past sent & received',
      businessSummaryTitle: 'Business Summary',
      businessSummarySubtitle: 'Business income & expenses',
      helpTitle: 'Help',
      helpSubtitle: 'Chat & voice support',
      guidanceTitle: 'Guidance / Tutorial',
      guidanceSubtitle: 'Step-by-step visual & voice guide',
      manageAccountsTitle: 'Manage Accounts',
      manageAccountsSubtitle: 'Add, switch or remove accounts',
      voiceGuideButton: 'Voice Assistant & Guide',
      homeVoiceSummary:
        'You are on SwarPay Home. Tap Scan QR at the top to pay a shop, or choose Send Money, Check Balance, Transaction History, Help, Guidance, or Manage Accounts.',
    },
    accounts: {
      screenTitle: 'Manage Accounts',
      subtitle:
        'Add multiple simulated bank accounts and switch between Personal and Business accounts.',
      pendingBackendBanner:
        'Backend Sync Pending – Member 2: Bank account APIs (/bank-accounts) are not yet implemented in the backend. Simulated academic accounts are stored locally on device.',
      activeBadge: 'ACTIVE',
      selectButton: 'Set Active',
      removeButton: 'Remove',
      addAccountTitle: 'Add Simulated Bank Account',
      addAccountButton: 'Add Account',
      confirmRemoveTitle: 'Remove Account?',
      confirmRemoveMessage:
        'Are you sure you want to remove this simulated account?',
      emptyList: 'No simulated accounts added yet. Add one below.',
      voiceSummaryPrefix: 'Active account is',
      readAccountsAloud: 'Read Active Account Aloud',
    },
    balance: {
      screenTitle: 'Check Balance',
      subtitle: 'Your balance stays hidden by default for privacy.',
      accountBalanceLabel: 'Account Balance',
      hiddenValue: '₹ ••••••',
      unavailableValue: 'Unavailable',
      revealButton: 'Tap to Reveal Balance',
      hideButton: 'Hide Balance',
      pendingMessage:
        'Balance enquiry will be available after backend integration.',
      demoOrAuthMessage:
        'Balance enquiry will be available after backend integration. Sign in with a verified account once Member 2 adds the balance endpoint.',
      checkingMessage: 'Checking balance with SwarPay server...',
      voicePending:
        'Balance enquiry will be available after backend integration.',
    },
    sendMoney: {
      screenTitle: 'Send Money',
      backendLimitNote:
        'Backend note: Current POST /transactions/send requires receiver email. Mobile number, UPI ID, and contact lookup are Pending – Member 2.',
      recipientMethodLabel: 'Choose Recipient Method',
      methodContacts: 'Contacts',
      methodMobile: 'Mobile',
      methodUpi: 'UPI ID',
      methodEmail: 'Email (API)',
      pickFromContactsBtn: 'Choose from Phone Contacts',
      contactsDeniedError:
        'Contacts permission was denied. Please grant permission or enter the mobile number / UPI ID manually.',
      contactsUnavailableWeb:
        'Phone contact picker is available on Android/iOS mobile devices. Please enter mobile number, UPI ID, or email below.',
      contactsEmpty: 'No contacts with phone numbers were found on this device.',
      chooseContactTitle: 'Select a Contact',
      selectedRecipientLabel: 'Selected Recipient',
      mobileInputLabel: 'Recipient Mobile Number',
      mobileInputPlaceholder: 'Enter 10-digit mobile number',
      upiInputLabel: 'Recipient UPI ID',
      upiInputPlaceholder: 'e.g. shop@swarpay',
      emailInputLabel: 'Recipient Email (Current Backend Field)',
      emailInputPlaceholder: 'receiver@example.com',
      amountLabel: 'Amount (₹)',
      amountPlaceholder: 'Enter amount (e.g. 250)',
      noteLabel: 'Note (Optional)',
      notePlaceholder: 'Payment note',
      reviewButton: 'Review Payment',
      reviewCardTitle: 'Review Payment Details',
      recipientSummaryLabel: 'Recipient',
      amountSummaryLabel: 'Amount',
      noteSummaryLabel: 'Note',
      defaultNote: 'Payment',
      pinConfirmLabel: 'Enter UPI PIN to Confirm',
      pinPendingNote:
        'PIN Verification: Enter your 4 or 6 digit PIN to confirm. Backend PIN verification is Pending – Member 2 (PIN is never stored or spoken).',
      readDetailsAloud: 'Read Payment Details Aloud',
      confirmAndPayButton: 'Confirm & Pay',
      editDetailsButton: 'Edit Details',
      viewHistoryButton: 'View Transaction History',
      processingMessage: 'Processing simulated transfer...',
      demoBlockedError:
        'Demo Preview Mode: Cannot confirm simulated payment without an authenticated backend session.',
      recipientEmailRequiredForBackend:
        'Current backend POST /transactions/send requires a valid receiver email. Mobile/UPI transfer support is Pending – Member 2.',
      voiceFieldPrompt:
        'Enter the recipient, amount, and optional note. SwarPay will read the summary aloud before you enter your PIN.',
    },
    history: {
      screenTitle: 'Transaction History',
      demoNotice:
        'Demo Preview Mode: No fake transactions are shown. Sign in with a verified backend session to fetch GET /transactions/history.',
      emptyState: 'No transactions found yet.',
      sentBadge: 'SENT',
      receivedBadge: 'RECEIVED',
      fromLabel: 'From',
      toLabel: 'To',
      noteLabel: 'Note',
      dateLabel: 'Date',
      statusLabel: 'Status',
      referenceLabel: 'Reference ID',
      refreshButton: 'Refresh History',
      detailTitle: 'Transaction Summary',
      speakSummaryButton: 'Speak Summary',
      closeDetailButton: 'Close',
      tapToInspectHint: 'Tap any transaction for full summary & voice readback',
    },
    business: {
      screenTitle: 'Business Summary',
      subtitle:
        'Integration Ready for Member 4 (Daily Income & Expense Tracking)',
      demoNotice:
        'Demo Preview Mode: Sign in with a verified Business account to query GET /transactions/business/summary.',
      notBusinessNotice:
        'Current backend restricts GET /transactions/business/summary to accounts with account_type = "business".',
      scopeBadge: 'Scope: All-Time Totals (Daily filter Pending – Member 2)',
      allTimeIncome: 'All-Time Income',
      allTimeExpenses: 'All-Time Expenses',
      currentBalance: 'Current Balance',
      txnsSuffix: 'txns',
      allTimeFootnote:
        'Note: These totals are all-time backend figures, not today-only daily totals. Daily summary filtering is Pending – Member 2.',
      refreshButton: 'Refresh Summary',
      readSummaryAloud: 'Speak Business Summary',
    },
    qr: {
      screenTitle: 'Scan QR to Pay',
      description:
        'Module Ready for Member 4: Camera permission handling, QR scanning, format validation, recipient confirmation, and handoff to Send Money.',
      contractTitle: 'Member 4 Integration Contract',
      step1: '1. Camera Permission: Request permission safely via QrPermissionStatus',
      step2:
        '2. Format Validation: Return QrParseResult (reject unsupported / non-payment QR codes)',
      step3:
        '3. Confirmation & Handoff: Confirm recipient and navigate to SendMoney with ParsedQrRecipient',
      step4:
        '4. Backend Dependency: Recipient lookup & phone/UPI transfer in POST /transactions/send (Pending – Member 2)',
      goToSendMoney: 'Go to Send Money',
      readInstructionsAloud: 'Listen to QR Instructions',
    },
    help: {
      screenTitle: 'Help & Support Chat',
      welcomeMessage:
        'Hello! Ask me how to scan QR codes, send money, check balance, or manage your accounts.',
      inputPlaceholder: 'Type your question here...',
      sendQuestionButton: 'Ask',
      micInputButton: 'Voice Input',
      micPendingNotice:
        'Microphone voice transcription will connect to Member 3 (BHASHINI STT). Tap a quick topic or type a question below.',
      quickPromptsTitle: 'Quick Help Topics',
      openTutorialButton: 'Open Step-by-Step Tutorial',
      speakLastAnswer: 'Speak Answer',
      quickTopics: [
        {
          id: 'qr',
          question: 'How do I pay by scanning a QR code?',
          answer:
            'Tap the large Scan QR card on Home, point the camera at the shop QR code, verify the shop name, enter the amount, and confirm with your PIN.',
        },
        {
          id: 'send',
          question: 'How do I send money to a mobile number?',
          answer:
            'Tap Send Money, choose Contacts or Mobile, enter the amount, listen to the payment summary readback, and confirm with your secret PIN.',
        },
        {
          id: 'balance',
          question: 'Why is my balance hidden?',
          answer:
            'Your balance stays hidden by default so others nearby cannot see it. Open Check Balance and tap Reveal Balance to check it safely.',
        },
        {
          id: 'accounts',
          question: 'How do I switch between Personal and Business accounts?',
          answer:
            'Open Manage Accounts from Home to add accounts or select which account is active. Business Summary appears whenever a Business account is selected.',
        },
      ],
    },
    voice: {
      screenTitle: 'Telugu & English Voice Assistant',
      subtitle:
        'Integration Ready for Member 3 (BHASHINI STT / TTS + Rule-Based Intent Matcher)',
      targetsTitle: 'Supported Voice Navigation Targets',
      targetsHint:
        'Voice intents route directly through VoiceNavigationCallbacks without duplicating screens:',
      helpTitle: 'Voice Help',
      helpBody:
        'Tap any command target below to verify shared navigation. Member 3 will bind live BHASHINI speech input to these callbacks.',
      speakCommandsButton: 'Speak Available Commands',
    },
    profile: {
      screenTitle: 'My Profile',
      demoProfileLabel: 'Demo Preview Profile',
      authProfileLabel: 'Authenticated Profile',
      demoNotice:
        'Demo Preview Mode: Sign in with a verified backend session to load profile data from GET /users/me.',
      mobileLabel: 'Mobile Number',
      emailLabel: 'Email',
      activeAccountLabel: 'Active Simulated Account',
      manageAccountsButton: 'Manage Bank Accounts',
      replayTutorialButton: 'Replay Guided Tutorial',
      refreshButton: 'Refresh Profile',
      readProfileAloud: 'Read Profile Aloud',
    },
    settings: {
      screenTitle: 'Settings',
      languageLabel: 'App Language (తెలుగు / English)',
      backendConfigLabel: 'Backend API Configuration',
      configuredPrefix: 'Configured',
      notConfigured:
        'Not configured (set EXPO_PUBLIC_API_BASE_URL in frontend/.env)',
      openHelpButton: 'Open Help & Voice Support',
      openTutorialButton: 'Open Guided Tutorial',
      readSettingsAloud: 'Read Settings Aloud',
    },
    navigation: {
      login: 'Login',
      register: 'Register',
      home: 'SwarPay',
      tutorial: 'Guidance / Tutorial',
      balance: 'Check Balance',
      sendMoney: 'Send Money',
      history: 'Transaction History',
      scanQr: 'Scan QR',
      businessSummary: 'Business Summary',
      manageAccounts: 'Manage Accounts',
      help: 'Help & Support',
      profile: 'Profile',
      settings: 'Settings',
      voiceAssistant: 'Voice Assistant',
    },
  },
  te: {
    common: {
      appName: 'స్వర్‌పే',
      appTagline: 'వాయిస్ ఆధారిత UPI చెల్లింపు సహాయకుడు',
      backToHome: 'హోమ్‌కు వెళ్ళండి',
      back: 'వెనుకకు',
      cancel: 'రద్దు చేయండి',
      confirm: 'నిర్ధారించండి',
      retry: 'మళ్ళీ ప్రయత్నించండి',
      loading: 'దయచేసి వేచి ఉండండి...',
      save: 'సేవ్ చేయండి',
      delete: 'తొలగించండి',
      edit: 'సవరించండి',
      personal: 'వ్యక్తిగతం',
      business: 'వ్యాపారం',
      english: 'English',
      telugu: 'తెలుగు',
      logout: 'లాగౌట్',
      demoModeBanner:
        'డెమో UI ప్రివ్యూ మోడ్ (బ్యాకెండ్ లాగిన్ కాలేదు). నకిలీ డేటా లేకుండా స్క్రీన్‌లను చూడవచ్చు.',
      simulatedMvpNotice:
        'విద్యాపరమైన డెమో యాప్ – నిజమైన బ్యాంకు వివరాలు లేదా నిజమైన డబ్బు పంపబడదు.',
      listenInstructions: 'సూచనలు వినండి',
      speaking: 'మాట్లాడుతోంది...',
      stopVoice: 'మాట ఆపండి',
      voiceInputSoon:
        'లైవ్ తెలుగు వాయిస్ గుర్తింపు త్వరలో మెంబర్ 3 (భాషిణి) ద్వారా జతచేయబడుతుంది. ప్రస్తుతం కీబోర్డ్ ద్వారా టైప్ చేయవచ్చు.',
    },
    welcome: {
      title: 'స్వర్‌పేకు స్వాగతం',
      subtitle: 'తెలుగు మరియు ఇంగ్లీష్‌లో సులభమైన వాయిస్ చెల్లింపులు',
      description:
        'అందరికీ సులభంగా అర్థమయ్యే సురక్షిత డిజిటల్ చెల్లింపుల యాప్. మీ భాషను ఎంచుకుని ముందుకు వెళ్ళండి.',
      selectLanguage: 'భాషను ఎంచుకోండి',
      newUserTitle: 'నేను కొత్త వినియోగదారుడిని – రిజిస్టర్',
      newUserSubtitle: 'కొత్త స్వర్‌పే ఖాతా మరియు రహస్య పిన్ సృష్టించండి',
      existingUserTitle: 'నాకు ఇప్పటికే ఖాతా ఉంది – లాగిన్',
      existingUserSubtitle: 'మీ మొబైల్ నంబర్ మరియు పిన్‌తో లాగిన్ అవ్వండి',
      demoPreviewButton: 'యాప్ స్క్రీన్‌లను చూడండి (డెమో మోడ్)',
      demoPreviewHint:
        'ప్రస్తుత బ్యాకెండ్‌లో ఈమెయిల్ మరియు పాస్‌వర్డ్ ఉంది. యాప్ స్క్రీన్‌లను చూడడానికి డెమో ప్రివ్యూ ఉపయోగించండి.',
      voiceInstructions:
        'స్వర్‌పేకు స్వాగతం. కొత్త ఖాతా తెరవడానికి, నేను కొత్త వినియోగదారుడిని రిజిస్టర్ బటన్ నొక్కండి. ఇప్పటికే ఖాతా ఉంటే, లాగిన్ బటన్ నొక్కండి.',
    },
    auth: {
      loginTitle: 'మొబైల్ నంబర్ & పిన్‌తో లాగిన్',
      loginSubtitle: 'మీ 10 అంకెల మొబైల్ నంబర్ మరియు రహస్య పిన్ నమోదు చేయండి.',
      mobileLabel: 'మొబైల్ నంబర్',
      mobilePlaceholder: '10 అంకెల మొబైల్ నంబర్ నమోదు చేయండి',
      pinLabel: 'యాప్ పిన్',
      pinPlaceholder: '4 లేదా 6 అంకెల పిన్ నమోదు చేయండి',
      loginButton: 'లాగిన్',
      verifyingLogin: 'స్వర్‌పే సర్వర్‌తో తనిఖీ చేస్తోంది...',
      loginSuccessTitle: 'లాగిన్ విజయవంతమైంది',
      loginSuccessMessage: 'మీరు స్వర్‌పేలోకి లాగిన్ అయ్యారు.',
      loginSuccessSpeech: 'లాగిన్ విజయవంతమైంది. స్వర్‌పేకు తిరిగి స్వాగతం.',
      newUserLinkPrefix: 'స్వర్‌పేకు కొత్తవారా?',
      newUserLinkAction: 'ఇక్కడ రిజిస్టర్ అవ్వండి',
      registerTitle: 'స్వర్‌పే ఖాతా సృష్టించండి',
      registerSubtitle:
        'మీ వివరాలు, రహస్య పిన్ మరియు మొదటి డెమో బ్యాంకు ఖాతా వివరాలు నమోదు చేయండి.',
      fullNameLabel: 'పూర్తి పేరు',
      fullNamePlaceholder: 'మీ పూర్తి పేరు నమోదు చేయండి',
      createPinLabel: 'కొత్త పిన్ సృష్టించండి',
      createPinPlaceholder: '4 లేదా 6 అంకెల పిన్',
      confirmPinLabel: 'పిన్ నిర్ధారించండి',
      confirmPinPlaceholder: 'పిన్ మళ్ళీ నమోదు చేయండి',
      initialAccountSectionTitle: 'మొదటి డెమో బ్యాంకు ఖాతా వివరాలు',
      initialAccountSectionHint:
        'బ్యాంకు ఖాతాలు మీ ప్రొఫైల్ నుండి వేరుగా ఉంటాయి. ఖాతా రకం ప్రతి బ్యాంకు ఖాతాకు ఉంటుంది. నిజమైన బ్యాంకు నంబర్లు ఇవ్వకండి.',
      accountNameLabel: 'ఖాతా పేరు',
      accountNamePlaceholder: 'ఉదా: నా పొదుపు ఖాతా లేదా కిరాణా షాప్',
      accountTypeLabel: 'ఖాతా రకం',
      simulatedAccNumberLabel: 'డెమో ఖాతా నంబర్',
      simulatedAccNumberPlaceholder: '8–12 అంకెల డెమో నంబర్',
      generateDemoAccountBtn: 'డెమో ఖాతా ID తయారు చేయండి',
      mockUpiLabel: 'డెమో UPI ID (ఐచ్ఛికం)',
      mockUpiPlaceholder: 'ఉదా: 9876543210@swarpay',
      registerButton: 'ఖాతా సృష్టించండి',
      creatingAccount: 'మీ ఖాతా తయారవుతోంది...',
      registerSuccessTitle: 'రిజిస్ట్రేషన్ విజయవంతమైంది',
      registerSuccessMessage:
        'మీ స్వర్‌పే ఖాతా సిద్ధమైంది. ఇప్పుడు యాప్ ఎలా ఉపయోగించాలో చిన్న మార్గదర్శి చూద్దాం.',
      registerSuccessSpeech:
        'రిజిస్ట్రేషన్ విజయవంతమైంది. స్వర్‌పేకు స్వాగతం. ఇప్పుడు మార్గదర్శి మొదలవుతుంది.',
      continueToTutorial: 'మార్గదర్శి ప్రారంభించండి',
      existingUserLinkPrefix: 'ఇప్పటికే ఖాతా ఉందా?',
      existingUserLinkAction: 'లాగిన్‌కు వెళ్ళండి',
      loginVoicePrompt:
        'మీ పది అంకెల మొబైల్ నంబర్ మరియు నాలుగు లేదా ఆరు అంకెల పిన్ నమోదు చేసి లాగిన్ నొక్కండి.',
      registerVoicePrompt:
        'మీ పూర్తి పేరు, మొబైల్ నంబర్, పిన్ మరియు మొదటి డెమో బ్యాంకు ఖాతా వివరాలు నమోదు చేయండి.',
      showLabel: 'చూపించు',
      hideLabel: 'దాచు',
    },
    validation: {
      fullNameRequired: 'దయచేసి మీ పూర్తి పేరు నమోదు చేయండి.',
      fullNameMin: 'పూర్తి పేరు కనీసం 3 అక్షరాలు ఉండాలి.',
      fullNameMax: 'పూర్తి పేరు 50 అక్షరాల కంటే ఎక్కువ ఉండకూడదు.',
      mobileRequired: 'దయచేసి మీ మొబైల్ నంబర్ నమోదు చేయండి.',
      mobileDigits: 'మొబైల్ నంబర్ ఖచ్చితంగా 10 అంకెలు ఉండాలి.',
      mobileInvalidIndian: 'సరైన 10 అంకెల భారతీయ మొబైల్ నంబర్ ఇవ్వండి.',
      pinRequired: 'దయచేసి మీ 4 లేదా 6 అంకెల పిన్ నమోదు చేయండి.',
      pinInvalid: 'పిన్ 4 లేదా 6 అంకెలు మాత్రమే ఉండాలి.',
      confirmPinRequired: 'దయచేసి మీ పిన్‌ను మళ్ళీ నమోదు చేయండి.',
      pinMismatch: 'పిన్ మరియు నిర్ధారణ పిన్ సరిపోలలేదు.',
      accountNameRequired: 'దయచేసి ఖాతా పేరు నమోదు చేయండి.',
      simulatedAccRequired:
        'కనీసం 4 అంకెల డెమో ఖాతా నంబర్ నమోదు చేయండి లేదా తయారు చేయండి.',
      invalidAmount: 'సున్నా కంటే ఎక్కువ సరైన మొత్తం నమోదు చేయండి.',
      invalidEmail:
        'ప్రస్తుత బ్యాకెండ్‌కు సరైన రిసీవర్ ఈమెయిల్ అవసరం (మొబైల్/UPI మెంబర్ 2 వద్ద పెండింగ్‌లో ఉంది).',
      invalidUpi: 'సరైన UPI ID నమోదు చేయండి (ఉదా: name@swarpay).',
    },
    tutorial: {
      screenTitle: 'స్వర్‌పే మార్గదర్శి',
      stepPrefix: 'దశ',
      of: '/',
      previous: 'మునుపటి',
      next: 'తరువాత',
      skipTutorial: 'దాటవేయండి',
      replayVoice: 'మళ్ళీ వినండి',
      finish: 'పూర్తయింది',
      steps: [
        {
          title: 'స్వర్‌పేకు స్వాగతం',
          description:
            'స్వర్‌పే ద్వారా మీరు తెలుగు లేదా ఇంగ్లీష్ వాయిస్ సహాయంతో సులభంగా డబ్బు పంపవచ్చు, QR స్కాన్ చేయవచ్చు మరియు బ్యాలెన్స్ చూడవచ్చు.',
          voiceText:
            'మొదటి దశ. స్వర్‌పేకు స్వాగతం. తెలుగు వాయిస్ సహాయంతో మీరు సులభంగా డిజిటల్ చెల్లింపులు చేయవచ్చు.',
          highlightTip: 'ప్రతి స్క్రీన్‌లో పెద్ద బటన్లు మరియు వాయిస్ సహాయం ఉంటుంది.',
        },
        {
          title: 'QR కోడ్ ఎలా స్కాన్ చేయాలి',
          description:
            'హోమ్ స్క్రీన్ పైభాగంలో ఉన్న పెద్ద QR స్కాన్ కార్డును నొక్కి, షాప్ QR కోడ్‌ను స్కాన్ చేసి, పేరు సరిచూసి పిన్‌తో చెల్లించండి.',
          voiceText:
            'రెండవ దశ. షాప్‌లో చెల్లించడానికి హోమ్ స్క్రీన్ పైనున్న QR స్కాన్ బటన్ నొక్కి, పేరు చూసి పిన్‌తో చెల్లించండి.',
          highlightTip: 'డబ్బు పంపే ముందు రిసీవర్ పేరును తప్పక సరిచూడండి.',
        },
        {
          title: 'డబ్బు ఎలా పంపాలి',
          description:
            'డబ్బు పంపండి నొక్కి, కాంటాక్ట్, మొబైల్ నంబర్ లేదా UPI ID ఎంచుకొని మొత్తం నమోదు చేయండి. పిన్ ఇచ్చే ముందు వివరాలు వినిపించబడతాయి.',
          voiceText:
            'మూడవ దశ. డబ్బు పంపండి నొక్కి మొబైల్ నంబర్ లేదా UPI ID ద్వారా డబ్బు పంపవచ్చు. పిన్ ఎప్పుడూ బయటకు చెప్పబడదు.',
          highlightTip: 'మీ రహస్య పిన్ ఎప్పటికీ వాయిస్‌లో చదవబడదు.',
        },
        {
          title: 'బ్యాలెన్స్ ఎలా చూడాలి',
          description:
            'భద్రత కోసం మీ బ్యాలెన్స్ దాచబడి ఉంటుంది. బ్యాలెన్స్ చూడండి తెరిచి, బ్యాలెన్స్ చూపించు బటన్ నొక్కిన తర్వాతే కనిపిస్తుంది.',
          voiceText:
            'నాలుగవ దశ. భద్రత కోసం మీ బ్యాలెన్స్ దాచి ఉంచబడుతుంది. మీరు నొక్కినప్పుడే బ్యాలెన్స్ చూపించబడుతుంది.',
          highlightTip: 'పక్కన ఉన్నవారికి మీ బ్యాలెన్స్ కనిపించకుండా ఉంటుంది.',
        },
        {
          title: 'లావాదేవీల చరిత్ర ఎలా చూడాలి',
          description:
            'లావాదేవీల చరిత్రలో పంపిన మరియు వచ్చిన చెల్లింపులను చూడవచ్చు. ఏదైనా చెల్లింపుపై నొక్కి పూర్తి సారాంశాన్ని వినవచ్చు.',
          voiceText:
            'ఐదవ దశ. లావాదేవీల చరిత్రలో పాత చెల్లింపులన్నీ ఉంటాయి. ఏదైనా చెల్లింపును నొక్కి సారాంశం వినవచ్చు.',
          highlightTip: 'ఆకుపచ్చ రంగు వచ్చిన డబ్బును, ఎరుపు రంగు పంపిన డబ్బును చూపిస్తుంది.',
        },
        {
          title: 'వాయిస్ కమాండ్లు ఎలా ఉపయోగించాలి',
          description:
            'ప్రతి స్క్రీన్‌లో ఉన్న వాయిస్ బటన్ నొక్కి తెలుగు లేదా ఇంగ్లీష్‌లో సూచనలు వినవచ్చు లేదా కమాండ్లు ఇవ్వవచ్చు.',
          voiceText:
            'ఆరవ దశ. ఏ స్క్రీన్‌లోనైనా వాయిస్ బటన్ నొక్కి సూచనలు వినండి లేదా వాయిస్ నావిగేషన్ ఉపయోగించండి.',
          highlightTip: 'వాయిస్ కమాండ్లు నేరుగా యాప్ స్క్రీన్లను తెరుస్తాయి.',
        },
        {
          title: 'సహాయం మరియు మార్గదర్శి ఎలా వాడాలి',
          description:
            'సహాయం స్క్రీన్‌లో చాట్ ద్వారా ప్రశ్నలు అడగవచ్చు, సమాధానాలు వినవచ్చు, మరియు మార్గదర్శిని ఎప్పుడైనా మళ్ళీ చూడవచ్చు.',
          voiceText:
            'ఏడవ దశ. సందేహాలు ఉంటే సహాయం చాట్ తెరవండి లేదా మార్గదర్శి ద్వారా మళ్ళీ నేర్చుకోండి.',
          highlightTip: 'హోమ్ మరియు ప్రొఫైల్ నుండి ఎప్పుడైనా చూడవచ్చు.',
        },
        {
          title: 'భాష మార్చడం & ఖాతాల నిర్వహణ',
          description:
            'పైభాగంలో ఉన్న భాష బటన్‌తో తెలుగు మరియు ఇంగ్లీష్ మార్చుకోవచ్చు. ఖాతాల నిర్వహణలో వ్యక్తిగత మరియు వ్యాపార ఖాతాలను జతచేయవచ్చు.',
          voiceText:
            'ఎనిమిదవ దశ. పైనున్న భాష బటన్‌తో తెలుగు ఇంగ్లీష్ మార్చుకోండి. వ్యాపార ఖాతా ఎంచుకుంటే వ్యాపార సారాంశం కనిపిస్తుంది.',
          highlightTip: 'వ్యాపార ఖాతా ఎంచుకున్నప్పుడే వ్యాపార సారాంశం కనిపిస్తుంది.',
        },
      ],
    },
    home: {
      welcomePrefix: 'నమస్కారం',
      guestName: 'స్వర్‌పే అతిథి',
      activeAccountPrefix: 'ప్రస్తుత ఖాతా',
      noAccountSelected: 'బ్యాంకు ఖాతా ఎంచుకోబడలేదు',
      scanQrTitle: 'QR స్కాన్ చేసి చెల్లించండి',
      scanQrSubtitle: 'షాప్ లేదా వ్యక్తి QR కోడ్‌ను స్కాన్ చేయండి',
      sendMoneyTitle: 'డబ్బు పంపండి',
      sendMoneySubtitle: 'కాంటాక్ట్స్, మొబైల్ లేదా UPI',
      checkBalanceTitle: 'బ్యాలెన్స్ చూడండి',
      checkBalanceSubtitle: 'మీరు నొక్కితేనే కనిపిస్తుంది',
      historyTitle: 'లావాదేవీల చరిత్ర',
      historySubtitle: 'పంపిన & వచ్చిన వివరాలు',
      businessSummaryTitle: 'వ్యాపార సారాంశం',
      businessSummarySubtitle: 'వ్యాపార ఆదాయం & ఖర్చులు',
      helpTitle: 'సహాయం',
      helpSubtitle: 'చాట్ & వాయిస్ సహాయం',
      guidanceTitle: 'మార్గదర్శి / ట్యుటోరియల్',
      guidanceSubtitle: 'దశలవారీ దృశ్య & వాయిస్ గైడ్',
      manageAccountsTitle: 'ఖాతాల నిర్వహణ',
      manageAccountsSubtitle: 'ఖాతాలు జతచేయండి లేదా మార్చండి',
      voiceGuideButton: 'వాయిస్ సహాయకుడు & గైడ్',
      homeVoiceSummary:
        'మీరు స్వర్‌పే హోమ్ స్క్రీన్‌లో ఉన్నారు. పైనున్న QR స్కాన్ బటన్ నొక్కి చెల్లించవచ్చు, లేదా డబ్బు పంపండి, బ్యాలెన్స్, లావాదేవీల చరిత్ర, సహాయం, మార్గదర్శి లేదా ఖాతాల నిర్వహణ ఎంచుకోండి.',
    },
    accounts: {
      screenTitle: 'ఖాతాల నిర్వహణ',
      subtitle:
        'అనేక డెమో బ్యాంకు ఖాతాలను జతచేసి వ్యక్తిగతం లేదా వ్యాపారం ఎంచుకోండి.',
      pendingBackendBanner:
        'బ్యాకెండ్ పెండింగ్ – మెంబర్ 2: బ్యాంకు ఖాతాల API (/bank-accounts) ఇంకా సిద్ధం కాలేదు. ప్రస్తుతానికి డెమో ఖాతాలు ఫోన్‌లో సేవ్ అవుతాయి.',
      activeBadge: 'చురుకుగా ఉంది',
      selectButton: 'ఎంచుకోండి',
      removeButton: 'తొలగించండి',
      addAccountTitle: 'కొత్త డెమో బ్యాంకు ఖాతా జతచేయండి',
      addAccountButton: 'ఖాతా జతచేయండి',
      confirmRemoveTitle: 'ఖాతా తొలగించాలా?',
      confirmRemoveMessage:
        'మీరు ఈ డెమో ఖాతాను ఖచ్చితంగా తొలగించాలనుకుంటున్నారా?',
      emptyList: 'ఇంకా ఏ డెమో ఖాతా జతచేయబడలేదు. క్రింద జతచేయండి.',
      voiceSummaryPrefix: 'ప్రస్తుతం ఎంచుకున్న ఖాతా',
      readAccountsAloud: 'ప్రస్తుత ఖాతా వివరాలు వినండి',
    },
    balance: {
      screenTitle: 'బ్యాలెన్స్ చూడండి',
      subtitle: 'గోప్యత కోసం మీ బ్యాలెన్స్ సాధారణంగా దాచబడి ఉంటుంది.',
      accountBalanceLabel: 'ఖాతా బ్యాలెన్స్',
      hiddenValue: '₹ ••••••',
      unavailableValue: 'అందుబాటులో లేదు',
      revealButton: 'బ్యాలెన్స్ చూపించండి',
      hideButton: 'బ్యాలెన్స్ దాచండి',
      pendingMessage: 'బ్యాకెండ్ జతచేసిన తర్వాత బ్యాలెన్స్ విచారణ అందుబాటులో ఉంటుంది.',
      demoOrAuthMessage:
        'బ్యాకెండ్ జతచేసిన తర్వాత బ్యాలెన్స్ విచారణ అందుబాటులో ఉంటుంది. మెంబర్ 2 బ్యాలెన్స్ API ఇచ్చిన తర్వాత లాగిన్ అవ్వండి.',
      checkingMessage: 'స్వర్‌పే సర్వర్ నుండి బ్యాలెన్స్ తనిఖీ చేస్తోంది...',
      voicePending: 'బ్యాకెండ్ జతచేసిన తర్వాత బ్యాలెన్స్ విచారణ అందుబాటులో ఉంటుంది.',
    },
    sendMoney: {
      screenTitle: 'డబ్బు పంపండి',
      backendLimitNote:
        'బ్యాకెండ్ గమనిక: ప్రస్తుత POST /transactions/send కు రిసీవర్ ఈమెయిల్ అవసరం. మొబైల్ మరియు UPI లుకప్ మెంబర్ 2 వద్ద పెండింగ్‌లో ఉంది.',
      recipientMethodLabel: 'స్వీకర్త విధానాన్ని ఎంచుకోండి',
      methodContacts: 'కాంటాక్ట్స్',
      methodMobile: 'మొబైల్',
      methodUpi: 'UPI ID',
      methodEmail: 'ఈమెయిల్ (API)',
      pickFromContactsBtn: 'ఫోన్ కాంటాక్ట్స్ నుండి ఎంచుకోండి',
      contactsDeniedError:
        'కాంటాక్ట్స్ అనుమతి నిరాకరించబడింది. దయచేసి అనుమతి ఇవ్వండి లేదా నంబర్ టైప్ చేయండి.',
      contactsUnavailableWeb:
        'ఫోన్ కాంటాక్ట్స్ మొబైల్ యాప్‌లో మాత్రమే పనిచేస్తాయి. క్రింద మొబైల్, UPI ID లేదా ఈమెయిల్ నమోదు చేయండి.',
      contactsEmpty: 'ఫోన్ నంబర్లు ఉన్న కాంటాక్ట్స్ కనుగొనబడలేదు.',
      chooseContactTitle: 'కాంటాక్ట్ ఎంచుకోండి',
      selectedRecipientLabel: 'ఎంచుకున్న స్వీకర్త',
      mobileInputLabel: 'స్వీకర్త మొబైల్ నంబర్',
      mobileInputPlaceholder: '10 అంకెల మొబైల్ నంబర్',
      upiInputLabel: 'స్వీకర్త UPI ID',
      upiInputPlaceholder: 'ఉదా: shop@swarpay',
      emailInputLabel: 'స్వీకర్త ఈమెయిల్ (ప్రస్తుత బ్యాకెండ్)',
      emailInputPlaceholder: 'receiver@example.com',
      amountLabel: 'మొత్తం (₹)',
      amountPlaceholder: 'మొత్తం నమోదు చేయండి (ఉదా: 250)',
      noteLabel: 'గమనిక (ఐచ్ఛికం)',
      notePlaceholder: 'చెల్లింపు వివరాలు',
      reviewButton: 'వివరాలు పరిశీలించండి',
      reviewCardTitle: 'చెల్లింపు వివరాలు పరిశీలించండి',
      recipientSummaryLabel: 'స్వీకర్త',
      amountSummaryLabel: 'మొత్తం',
      noteSummaryLabel: 'గమనిక',
      defaultNote: 'చెల్లింపు',
      pinConfirmLabel: 'నిర్ధారించడానికి UPI పిన్ నమోదు చేయండి',
      pinPendingNote:
        'పిన్ నిర్ధారణ: మీ 4 లేదా 6 అంకెల పిన్ నమోదు చేయండి. బ్యాకెండ్ పిన్ తనిఖీ మెంబర్ 2 వద్ద పెండింగ్‌లో ఉంది (పిన్ సేవ్ లేదా చదవబడదు).',
      readDetailsAloud: 'చెల్లింపు వివరాలు వినండి',
      confirmAndPayButton: 'నిర్ధారించి చెల్లించండి',
      editDetailsButton: 'వివరాలు మార్చండి',
      viewHistoryButton: 'లావాదేవీల చరిత్ర చూడండి',
      processingMessage: 'డెమో చెల్లింపు జరుగుతోంది...',
      demoBlockedError:
        'డెమో మోడ్‌లో చెల్లింపు నిర్ధారించబడదు. నిజమైన బ్యాకెండ్ లాగిన్ అవసరం.',
      recipientEmailRequiredForBackend:
        'ప్రస్తుత POST /transactions/send API కు సరైన రిసీవర్ ఈమెయిల్ అవసరం. మొబైల్/UPI చెల్లింపు మెంబర్ 2 వద్ద పెండింగ్‌లో ఉంది.',
      voiceFieldPrompt:
        'స్వీకర్త, మొత్తం మరియు గమనిక నమోదు చేయండి. పిన్ ఇచ్చే ముందు వివరాలు వినిపించబడతాయి.',
    },
    history: {
      screenTitle: 'లావాదేవీల చరిత్ర',
      demoNotice:
        'డెమో మోడ్: నకిలీ లావాదేవీలు చూపబడవు. అసలు చరిత్ర కోసం బ్యాకెండ్ లాగిన్ అవసరం.',
      emptyState: 'ఇంకా ఏ లావాదేవీలు లేవు.',
      sentBadge: 'పంపినది',
      receivedBadge: 'వచ్చినది',
      fromLabel: 'నుండి',
      toLabel: 'కు',
      noteLabel: 'గమనిక',
      dateLabel: 'తేదీ',
      statusLabel: 'స్థితి',
      referenceLabel: 'రిఫరెన్స్ ID',
      refreshButton: 'మళ్ళీ లోడ్ చేయండి',
      detailTitle: 'లావాదేవీ సారాంశం',
      speakSummaryButton: 'సారాంశం వినండి',
      closeDetailButton: 'మూసివేయండి',
      tapToInspectHint: 'పూర్తి వివరాలు & వాయిస్ కోసం ఏదైనా లావాదేవీపై నొక్కండి',
    },
    business: {
      screenTitle: 'వ్యాపార సారాంశం',
      subtitle: 'మెంబర్ 4 కోసం సిద్ధంగా ఉంది (రోజువారీ ఆదాయం & ఖర్చులు)',
      demoNotice:
        'డెమో మోడ్: వ్యాపార ఖాతాతో బ్యాకెండ్ లాగిన్ అయినప్పుడే వివరాలు వస్తాయి.',
      notBusinessNotice:
        'ప్రస్తుత బ్యాకెండ్ business ఖాతాకు మాత్రమే GET /transactions/business/summary అనుమతిస్తుంది.',
      scopeBadge: 'పరిధి: మొత్తం కాలం (నేటి ఫిల్టర్ మెంబర్ 2 వద్ద పెండింగ్)',
      allTimeIncome: 'మొత్తం ఆదాయం',
      allTimeExpenses: 'మొత్తం ఖర్చులు',
      currentBalance: 'ప్రస్తుత బ్యాలెన్స్',
      txnsSuffix: 'లావాదేవీలు',
      allTimeFootnote:
        'గమనిక: ఇవి ఇప్పటివరకు ఉన్న మొత్తం లెక్కలు మాత్రమే, కేవలం ఈరోజు లెక్కలు కావు.',
      refreshButton: 'మళ్ళీ లోడ్ చేయండి',
      readSummaryAloud: 'వ్యాపార సారాంశం వినండి',
    },
    qr: {
      screenTitle: 'QR స్కాన్ చేసి చెల్లించండి',
      description:
        'మెంబర్ 4 కోసం సిద్ధంగా ఉంది: కెమెరా అనుమతి, QR స్కాన్, ఫార్మాట్ తనిఖీ, స్వీకర్త నిర్ధారణ మరియు డబ్బు పంపే స్క్రీన్‌కు మార్పిడి.',
      contractTitle: 'మెంబర్ 4 ఇంటిగ్రేషన్ వివరాలు',
      step1: '1. కెమెరా అనుమతి: QrPermissionStatus ద్వారా సురక్షిత అనుమతి',
      step2: '2. ఫార్మాట్ తనిఖీ: చెల్లని QR కోడ్‌లను QrParseResult ద్వారా తిరస్కరించడం',
      step3: '3. నిర్ధారణ: ParsedQrRecipient తో SendMoney కు వెళ్ళడం',
      step4: '4. బ్యాకెండ్ అవసరం: మొబైల్/UPI లుకప్ (మెంబర్ 2 వద్ద పెండింగ్)',
      goToSendMoney: 'డబ్బు పంపే స్క్రీన్‌కు వెళ్ళండి',
      readInstructionsAloud: 'QR సూచనలు వినండి',
    },
    help: {
      screenTitle: 'సహాయం & చాట్',
      welcomeMessage:
        'నమస్కారం! QR స్కాన్ చేయడం, డబ్బు పంపడం, బ్యాలెన్స్ చూడడం లేదా ఖాతాల గురించి అడగండి.',
      inputPlaceholder: 'మీ ప్రశ్నను ఇక్కడ టైప్ చేయండి...',
      sendQuestionButton: 'అడగండి',
      micInputButton: 'వాయిస్ ఇన్‌పుట్',
      micPendingNotice:
        'మైక్రోఫోన్ వాయిస్ గుర్తింపు మెంబర్ 3 (భాషిణి) ద్వారా జతచేయబడుతుంది. క్రింది అంశాన్ని నొక్కండి లేదా టైప్ చేయండి.',
      quickPromptsTitle: 'త్వరిత సహాయ అంశాలు',
      openTutorialButton: 'దశలవారీ మార్గదర్శి తెరవండి',
      speakLastAnswer: 'సమాధానం వినండి',
      quickTopics: [
        {
          id: 'qr',
          question: 'QR కోడ్ స్కాన్ చేసి ఎలా చెల్లించాలి?',
          answer:
            'హోమ్ పైనున్న పెద్ద QR స్కాన్ కార్డు నొక్కి, షాప్ QR స్కాన్ చేసి, పేరు సరిచూసి పిన్‌తో చెల్లించండి.',
        },
        {
          id: 'send',
          question: 'మొబైల్ నంబర్‌కు డబ్బు ఎలా పంపాలి?',
          answer:
            'డబ్బు పంపండి నొక్కి కాంటాక్ట్ లేదా మొబైల్ ఎంచుకుని మొత్తం ఇవ్వండి. వివరాలు వినిపించిన తర్వాత పిన్‌తో నిర్ధారించండి.',
        },
        {
          id: 'balance',
          question: 'నా బ్యాలెన్స్ ఎందుకు దాచబడింది?',
          answer:
            'భద్రత కోసం బ్యాలెన్స్ దాచబడి ఉంటుంది. బ్యాలెన్స్ చూడండి తెరిచి బటన్ నొక్కితేనే కనిపిస్తుంది.',
        },
        {
          id: 'accounts',
          question: 'వ్యక్తిగత మరియు వ్యాపార ఖాతాలను ఎలా మార్చాలి?',
          answer:
            'హోమ్‌లో ఖాతాల నిర్వహణ తెరిచి ఖాతాలను ఎంచుకోండి. వ్యాపార ఖాతా ఎంచుకుంటే వ్యాపార సారాంశం కనిపిస్తుంది.',
        },
      ],
    },
    voice: {
      screenTitle: 'తెలుగు & ఇంగ్లీష్ వాయిస్ సహాయకుడు',
      subtitle: 'మెంబర్ 3 కోసం సిద్ధంగా ఉంది (భాషిణి STT / TTS + కమాండ్లు)',
      targetsTitle: 'వాయిస్ నావిగేషన్ లక్ష్యాలు',
      targetsHint:
        'వాయిస్ కమాండ్లు VoiceNavigationCallbacks ద్వారా నేరుగా Shared స్క్రీన్లను తెరుస్తాయి:',
      helpTitle: 'వాయిస్ సహాయం',
      helpBody:
        'దిగువ ఉన్న ఏదైనా బటన్ నొక్కి నావిగేషన్ పరీక్షించవచ్చు. మెంబర్ 3 లైవ్ వాయిస్ ఇన్‌పుట్‌ను జతచేస్తారు.',
      speakCommandsButton: 'వాయిస్ కమాండ్లు వినండి',
    },
    profile: {
      screenTitle: 'నా ప్రొఫైల్',
      demoProfileLabel: 'డెమో ప్రివ్యూ ప్రొఫైల్',
      authProfileLabel: 'ధృవీకరించిన ప్రొఫైల్',
      demoNotice:
        'డెమో మోడ్: GET /users/me నుండి వివరాలు లోడ్ చేయడానికి బ్యాకెండ్ లాగిన్ అవసరం.',
      mobileLabel: 'మొబైల్ నంబర్',
      emailLabel: 'ఈమెయిల్',
      activeAccountLabel: 'ప్రస్తుత డెమో ఖాతా',
      manageAccountsButton: 'బ్యాంకు ఖాతాల నిర్వహణ',
      replayTutorialButton: 'మార్గదర్శి మళ్ళీ చూడండి',
      refreshButton: 'మళ్ళీ లోడ్ చేయండి',
      readProfileAloud: 'ప్రొఫైల్ వివరాలు వినండి',
    },
    settings: {
      screenTitle: 'సెట్టింగ్స్',
      languageLabel: 'యాప్ భాష (తెలుగు / English)',
      backendConfigLabel: 'బ్యాకెండ్ API సెటప్',
      configuredPrefix: 'సెట్ చేయబడింది',
      notConfigured: 'సెట్ కాలేదు (frontend/.env లో EXPO_PUBLIC_API_BASE_URL ఇవ్వండి)',
      openHelpButton: 'సహాయం & వాయిస్ తెరవండి',
      openTutorialButton: 'మార్గదర్శి తెరవండి',
      readSettingsAloud: 'సెట్టింగ్స్ వినండి',
    },
    navigation: {
      login: 'లాగిన్',
      register: 'రిజిస్టర్',
      home: 'స్వర్‌పే',
      tutorial: 'మార్గదర్శి',
      balance: 'బ్యాలెన్స్ చూడండి',
      sendMoney: 'డబ్బు పంపండి',
      history: 'లావాదేవీల చరిత్ర',
      scanQr: 'QR స్కాన్',
      businessSummary: 'వ్యాపార సారాంశం',
      manageAccounts: 'ఖాతాల నిర్వహణ',
      help: 'సహాయం',
      profile: 'ప్రొఫైల్',
      settings: 'సెట్టింగ్స్',
      voiceAssistant: 'వాయిస్ సహాయకుడు',
    },
  },
};
