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
    listenInstructions: string;
    speaking: string;
    stopVoice: string;
    voiceInputSoon: string;
    apiNotConfiguredError: string;
    serverUnreachableError: string;
    unexpectedError: string;
    teluguTtsMissing: string;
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
    speakLastFourBtn: string;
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
    loginFailedError: string;
    registerFailedError: string;
    mobilePinMismatchError: string;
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
    availableBalanceLabel: string;
    tapToSwitchAccount: string;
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
    activeBadge: string;
    selectButton: string;
    detailsButton: string;
    removeButton: string;
    addAccountTitle: string;
    addAccountButton: string;
    confirmRemoveTitle: string;
    confirmRemoveMessage: string;
    detailsModalTitle: string;
    detailsNameLabel: string;
    detailsBankLabel: string;
    detailsHolderLabel: string;
    detailsTypeLabel: string;
    detailsNumberLabel: string;
    detailsUpiLabel: string;
    detailsBalanceLabel: string;
    detailsStatusLabel: string;
    emptyList: string;
    voiceSummaryPrefix: string;
    readAccountsAloud: string;
    ownerIsolatedNotice: string;
    selectBankTitle: string;
    selectBankSubtitle: string;
    selectBankLabel: string;
    selectBankPlaceholder: string;
    searchBankPlaceholder: string;
    noBanksFound: string;
    otherBanksLabel: string;
    customBankNameLabel: string;
    customBankNamePlaceholder: string;
    accountHolderLabel: string;
    accountHolderPlaceholder: string;
    openingBalanceLabel: string;
    bankNameRequired: string;
    accountHolderRequired: string;
  };
  balance: {
    screenTitle: string;
    subtitle: string;
    selectAccountLabel: string;
    accountBalanceLabel: string;
    hiddenValue: string;
    unavailableValue: string;
    pinInputLabel: string;
    enterPinPrompt: string;
    revealButton: string;
    hideButton: string;
    speakBalanceButton: string;
    balanceSpeechPrefix: string;
    pendingMessage: string;
    demoOrAuthMessage: string;
    checkingMessage: string;
    biometricCheckingMessage: string;
    noAccountSelectedError: string;
  };
  sendMoney: {
    screenTitle: string;
    simulatedUpiBanner: string;
    backendLimitNote: string;
    recipientMethodLabel: string;
    methodContacts: string;
    methodMobile: string;
    methodUpi: string;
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
    amountLabel: string;
    amountPlaceholder: string;
    noteLabel: string;
    notePlaceholder: string;
    reviewButton: string;
    reviewCardTitle: string;
    sourceAccountLabel: string;
    recipientSummaryLabel: string;
    amountSummaryLabel: string;
    noteSummaryLabel: string;
    defaultNote: string;
    pinConfirmLabel: string;
    readDetailsAloud: string;
    confirmAndPayButton: string;
    editDetailsButton: string;
    viewHistoryButton: string;
    paymentSuccessTitle: string;
    paymentFailedTitle: string;
    transactionPendingTitle: string;
    pendingFollowupNotice: string;
    processingMessage: string;
    demoBlockedError: string;
    pinVerificationPendingError: string;
    transferFailedError: string;
    recipientVerifiedPrefix: string;
    externalUpiBadge: string;
    externalUpiNotice: string;
    externalUpiBlockedSubmit: string;
    alreadyProcessedNotice: string;
    unverifiedRecipientError: string;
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
    statusCompleted: string;
    statusRecorded: string;
    statusPending: string;
    statusFailed: string;
    referenceLabel: string;
    refreshButton: string;
    detailTitle: string;
    speakSummaryButton: string;
    closeDetailButton: string;
    tapToInspectHint: string;
    loadFailedError: string;
  };
  business: {
    screenTitle: string;
    subtitle: string;
    demoNotice: string;
    notBusinessNotice: string;
    accessRestrictedTitle: string;
    switchBusinessHint: string;
    openManageAccountsBtn: string;
    scopeBadgeDaily: string;
    scopeBadge: string;
    dailyIncome: string;
    dailyExpenses: string;
    allTimeIncome: string;
    allTimeExpenses: string;
    netBalance: string;
    transactionCount: string;
    txnsSuffix: string;
    allTimeFootnote: string;
    refreshButton: string;
    readSummaryAloud: string;
    askVoiceButton: string;
    askVoiceHint: string;
    recentTransactionsTitle: string;
    emptyTransactions: string;
    failedExcludedNote: string;
    incomeBadge: string;
    expenseBadge: string;
    transactionIdLabel: string;
    timeLabel: string;
    typeLabel: string;
    missingDescriptionFallback: string;
    loadFailedError: string;
    todaySpeechPrefix: string;
  };
  qr: {
    screenTitle: string;
    description: string;
    frameInstruction: string;
    scannerHintSubtext: string;
    torchOnBtn: string;
    torchOffBtn: string;
    decodingLoader: string;
    cameraUnavailable: string;
    permissionDeniedActionHint: string;
    pickImageBtn: string;
    imageScanWebUnsupported: string;
    imageScanNoQrFound: string;
    scanAgainBtn: string;
    manualInputToggle: string;
    permissionTitle: string;
    permissionGranted: string;
    permissionDenied: string;
    permissionUndetermined: string;
    requestPermissionBtn: string;
    scannerPlaceholderNote: string;
    testPayloadLabel: string;
    testPayloadPlaceholder: string;
    parseQrButton: string;
    sampleValidBtn: string;
    sampleInvalidBtn: string;
    invalidQrError: string;
    confirmedCardTitle: string;
    merchantLabel: string;
    upiLabel: string;
    phoneLabel: string;
    presetAmountLabel: string;
    confirmAndProceed: string;
    contractTitle: string;
    step1: string;
    step2: string;
    step3: string;
    step4: string;
    goToSendMoney: string;
    readInstructionsAloud: string;
    detailsScreenTitle: string;
    detailsSubtitle: string;
    payeeNameLabel: string;
    qrTypeLabel: string;
    amountLabel: string;
    currencyLabel: string;
    noteLabel: string;
    merchantCategoryLabel: string;
    providerHintLabel: string;
    statusLabel: string;
    statusValidBadge: string;
    notAvailableValue: string;
    notSpecifiedValue: string;
    typePersonal: string;
    typeBusiness: string;
    typeUnknown: string;
    verificationOwnAccount: string;
    verificationBackend: string;
    verificationMerchantMetadata: string;
    verificationUnknownNote: string;
    privacyDisclosureNote: string;
    sendMoneyAction: string;
    doneAction: string;
    readDetailsAloud: string;
  };
  help: {
    screenTitle: string;
    ruleBasedBadge: string;
    welcomeMessage: string;
    inputPlaceholder: string;
    sendQuestionButton: string;
    micInputButton: string;
    micPendingNotice: string;
    quickPromptsTitle: string;
    openTutorialButton: string;
    speakLastAnswer: string;
    openModulePrefix: string;
    quickTopics: Array<{
      id: string;
      question: string;
      answer: string;
      route:
        | 'ScanQR'
        | 'SendMoney'
        | 'Balance'
        | 'ManageAccounts'
        | 'TransactionHistory'
        | 'BusinessSummary'
        | 'VoiceAssistant'
        | 'Tutorial';
      actionLabel: string;
    }>;
  };
  voice: {
    screenTitle: string;
    subtitle: string;
    targetsTitle: string;
    targetsHint: string;
    helpTitle: string;
    helpBody: string;
    speakCommandsButton: string;
    tapToSpeakCommand: string;
    listeningLabel: string;
    processingLabel: string;
    tapToStopLabel: string;
    retryVoiceLabel: string;
    heardPrefix: string;
    openingPrefix: string;
    unknownCommandPrompt: string;
    businessAccountRequiredSpeech: string;
    languageChangedSpeech: string;
    accountSwitchedSpeech: string;
    accountNotFoundSpeech: string;
    ttsUnavailableNotice: string;
    voiceConfirmTitle: string;
    voiceConfirmUseBtn: string;
    voiceConfirmRetryBtn: string;
    invalidVoiceFieldValue: string;
    testCommandLabel: string;
    testCommandPlaceholder: string;
    runCommandButton: string;
    changeLanguageLabel: string;
    selectAccountLabel: string;
    sendMoneyMissingRecipient: string;
    sendMoneyMissingAmount: string;
    sendMoneyVoiceConfirmAsk: string;
  };
  profile: {
    screenTitle: string;
    demoProfileLabel: string;
    authProfileLabel: string;
    demoNotice: string;
    mobileLabel: string;
    activeAccountLabel: string;
    availableTypesLabel: string;
    allAccountsLabel: string;
    manageAccountsButton: string;
    replayTutorialButton: string;
    refreshButton: string;
    readProfileAloud: string;
    loadFailedError: string;
  };
  settings: {
    screenTitle: string;
    languageLabel: string;
    openProfileButton: string;
    openHelpButton: string;
    openTutorialButton: string;
    readSettingsAloud: string;
    aboutTitle: string;
    aboutProjectLabel: string;
    aboutProjectValue: string;
    aboutDisclosure: string;
  };
  biometrics: {
    sectionTitle: string;
    enableButton: string;
    disableButton: string;
    enabledStatus: string;
    disabledStatus: string;
    unavailableNotice: string;
    loginButton: string;
    loginPrompt: string;
    enrollPrompt: string;
    balancePrompt: string;
    payPrompt: string;
    enterPinToEnable: string;
    authMethodLabel: string;
    payWithBiometricsBtn: string;
    payWithPinBtn: string;
    checkWithBiometricsBtn: string;
    checkWithPinBtn: string;
    cancelledOrFailed: string;
    notEnrolledHint: string;
    enrollSuccess: string;
    disableSuccess: string;
    fallbackToPinHint: string;
  };
  errors: {
    invalidCredentials: string;
    invalidPin: string;
    mobileAlreadyRegistered: string;
    upiAlreadyLinked: string;
    insufficientBalance: string;
    sameAccountTransfer: string;
    recipientNotFound: string;
    biometricFailed: string;
    biometricNotEnabled: string;
    networkError: string;
    requestTimeout: string;
    sessionExpired: string;
    businessAccountRequired: string;
    accountNotFound: string;
    duplicateTransferRef: string;
    serverError: string;
    genericRequestFailed: string;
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
    qrDetails: string;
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
      appTagline: 'Voice-First UPI Assistant for Illiterate and Low-Literacy Users',
      backToHome: 'Back to Home',
      back: 'Back',
      cancel: 'Cancel',
      confirm: 'Confirm',
      retry: 'Retry',
      loading: 'Please wait...',
      save: 'Save',
      delete: 'Remove',
      edit: 'Edit',
      personal: 'Savings Account',
      business: 'Current Account',
      english: 'English',
      telugu: 'తెలుగు',
      logout: 'Logout',
      demoModeBanner:
        'Preview Mode: Sign in with your account to use all features.',
      listenInstructions: 'Listen to Instructions',
      speaking: 'Speaking...',
      stopVoice: 'Stop Voice',
      voiceInputSoon:
        'Use the microphone button to speak, or type using your keyboard.',
      apiNotConfiguredError:
        'Service is temporarily unavailable. Please try again later.',
      serverUnreachableError:
        'Unable to connect right now. Please try again.',
      unexpectedError: 'Something went wrong. Please try again.',
      teluguTtsMissing:
        'Telugu voice output is not installed on this device. Install Telugu (India) under Android Text-to-Speech settings.',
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
      demoPreviewButton: 'Preview App',
      demoPreviewHint:
        'Explore SwarPay screens before signing in.',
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
      verifyingLogin: 'Signing in...',
      loginSuccessTitle: 'Login Successful',
      loginSuccessMessage: 'You are now signed in to SwarPay.',
      loginSuccessSpeech: 'Login successful. Welcome back to SwarPay.',
      newUserLinkPrefix: 'New to SwarPay?',
      newUserLinkAction: 'Register Here',
      registerTitle: 'Create SwarPay Account',
      registerSubtitle:
        'Enter your details, set a secret PIN, and add your first account.',
      fullNameLabel: 'Full Name',
      fullNamePlaceholder: 'Enter your full name',
      createPinLabel: 'Create App PIN',
      createPinPlaceholder: '4 or 6 numeric digits',
      confirmPinLabel: 'Confirm App PIN',
      confirmPinPlaceholder: 'Re-enter your PIN',
      initialAccountSectionTitle: 'Initial Bank Account',
      initialAccountSectionHint:
        'Enter your account details and choose Savings or Current Account. Do not enter real bank numbers.',
      accountNameLabel: 'Account Display Name',
      accountNamePlaceholder: 'e.g. My Savings or Kirana Shop',
      accountTypeLabel: 'Account Type',
      simulatedAccNumberLabel: 'Bank Account Identifier',
      simulatedAccNumberPlaceholder: 'Enter 8–12 digit account identifier',
      speakLastFourBtn: 'Hear Last 4 Digits',
      mockUpiLabel: 'UPI ID (Optional)',
      mockUpiPlaceholder: 'e.g. 9876543210@swarpay',
      registerButton: 'Create Account',
      creatingAccount: 'Creating your account...',
      registerSuccessTitle: 'Registration Successful',
      registerSuccessMessage:
        'Your SwarPay profile and initial account are ready. Next, let us walk through a quick guided tutorial.',
      registerSuccessSpeech:
        'Registration successful. Welcome to SwarPay. Opening your guided tutorial.',
      continueToTutorial: 'Start Guided Tutorial',
      existingUserLinkPrefix: 'Already have an account?',
      existingUserLinkAction: 'Back to Login',
      loginVoicePrompt:
        'Enter your ten digit mobile number and your secret four or six digit PIN, then tap Login.',
      registerVoicePrompt:
        'Enter your full name, mobile number, and secret PIN. Then select your bank, enter your account identifier, and choose Savings Account or Current Account.',
      showLabel: 'Show',
      hideLabel: 'Hide',
      loginFailedError: 'Login could not be completed. Please try again.',
      registerFailedError: 'Registration could not be completed. Please try again.',
      mobilePinMismatchError:
        'Please check your mobile number and PIN and try again.',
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
        'Please enter your bank account identifier (at least 4 digits).',
      invalidAmount: 'Enter a valid amount greater than zero.',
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
            'SwarPay is a voice-first digital payment app designed to help you pay easily in Telugu or English.',
          voiceText:
            'Step 1. Welcome to SwarPay. SwarPay is a simple voice-guided payment app in Telugu and English.',
          highlightTip: 'Large buttons and voice instructions are available on every screen.',
        },
        {
          title: 'Login & Account Management',
          description:
            'Sign in safely with your mobile number and secret PIN. Add and switch between Personal and Business accounts anytime.',
          voiceText:
            'Step 2. Log in with your mobile number and secret PIN. Use Manage Accounts to add or switch Personal and Business accounts.',
          highlightTip: 'Business Summary appears only when a Business account is selected.',
        },
        {
          title: 'Language Selection',
          description:
            'Tap the Telugu / English button at the top-right of the Home screen anytime to change all text and voice output.',
          voiceText:
            'Step 3. Tap the language button at the top right of Home anytime to switch between Telugu and English.',
          highlightTip: 'Your chosen language is saved automatically.',
        },
        {
          title: 'QR Scanning & Payment',
          description:
            'Tap the large Scan QR card at the top of Home, point your camera at a shop QR code, check the receiver name, and confirm with your PIN.',
          voiceText:
            'Step 4. Tap the large Scan QR card on Home, check the receiver name, enter the amount, and confirm with your PIN.',
          highlightTip: 'SwarPay rejects non-payment QR codes automatically.',
        },
        {
          title: 'Send Money',
          description:
            'Send money using Contacts, Mobile Number, or UPI ID. SwarPay reads out the receiver and amount before you enter your PIN.',
          voiceText:
            'Step 5. Open Send Money to pay a contact, mobile number, or UPI ID. Listen to the readback summary before entering your PIN.',
          highlightTip: 'SwarPay never speaks your secret PIN aloud.',
        },
        {
          title: 'Balance Enquiry',
          description:
            'Your balance stays hidden by default for privacy. Select an account, verify your PIN, and tap Reveal Balance to see it safely.',
          voiceText:
            'Step 6. Your balance stays hidden by default. Open Check Balance, select an account, verify your PIN, and tap to reveal it.',
          highlightTip: 'Hidden by default so others nearby cannot see your balance.',
        },
        {
          title: 'Transaction History',
          description:
            'View money sent and received in Transaction History. Tap any item to view full details and tap Speak Summary to listen.',
          voiceText:
            'Step 7. Open Transaction History to view past payments. Tap any transaction to read or hear its full summary.',
          highlightTip: 'Green shows money received; red shows money sent.',
        },
        {
          title: 'Help & Guidance',
          description:
            'Open Help anytime to ask questions by typing or voice, hear spoken answers, jump to any screen, or replay this tutorial.',
          voiceText:
            'Step 8. Open Help anytime for chat answers, voice support, or to replay this step-by-step tutorial.',
          highlightTip: 'You can reopen Guidance anytime from Home or Profile.',
        },
      ],
    },
    home: {
      welcomePrefix: 'Welcome',
      guestName: 'SwarPay Guest',
      activeAccountPrefix: 'Active Account',
      availableBalanceLabel: 'Available Balance',
      tapToSwitchAccount: 'Tap to switch or manage',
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
        'Add Indian bank accounts and switch between Savings and Current accounts.',
      activeBadge: 'ACTIVE',
      selectButton: 'Set Active',
      detailsButton: 'Details',
      removeButton: 'Remove',
      addAccountTitle: 'Add Bank Account',
      addAccountButton: 'Add Account',
      confirmRemoveTitle: 'Remove Account?',
      confirmRemoveMessage:
        'Are you sure you want to remove this account?',
      detailsModalTitle: 'Account Details',
      detailsNameLabel: 'Account Name',
      detailsBankLabel: 'Bank Name',
      detailsHolderLabel: 'Account Holder Name',
      detailsTypeLabel: 'Account Type',
      detailsNumberLabel: 'Masked Account Number',
      detailsUpiLabel: 'UPI ID',
      detailsBalanceLabel: 'Available Balance',
      detailsStatusLabel: 'Ownership & Status',
      emptyList: 'No accounts added yet. Add one below.',
      voiceSummaryPrefix: 'Active account is',
      readAccountsAloud: 'Read Active Account Aloud',
      ownerIsolatedNotice: 'Linked to your signed-in profile',
      selectBankTitle: 'Select Your Bank',
      selectBankSubtitle: 'Choose from Indian banks or search by name',
      selectBankLabel: 'Bank Name',
      selectBankPlaceholder: 'Tap to choose bank',
      searchBankPlaceholder: 'Search bank name (e.g. SBI, HDFC, ICICI)',
      noBanksFound: 'No matching bank found. Select Other Banks below.',
      otherBanksLabel: 'Other Banks',
      customBankNameLabel: 'Enter Bank Name',
      customBankNamePlaceholder: 'e.g. Andhra Pragathi Grameena Bank',
      accountHolderLabel: 'Account Holder Name',
      accountHolderPlaceholder: 'Enter account holder full name',
      openingBalanceLabel: 'Opening Balance',
      bankNameRequired: 'Please select or enter a bank name.',
      accountHolderRequired: 'Please enter the account holder name.',
    },
    balance: {
      screenTitle: 'Check Balance',
      subtitle: 'Your balance stays hidden by default for privacy.',
      selectAccountLabel: 'Select Account',
      accountBalanceLabel: 'Account Balance',
      hiddenValue: '₹ ••••••',
      unavailableValue: 'Unavailable',
      pinInputLabel: 'UPI PIN',
      enterPinPrompt: 'Verify with your UPI PIN or biometrics to view balance',
      revealButton: 'Verify UPI PIN & Reveal Balance',
      hideButton: 'Hide Balance',
      speakBalanceButton: 'Speak Balance Aloud',
      balanceSpeechPrefix: 'Available balance for',
      pendingMessage:
        'Unable to verify your PIN and fetch the account balance right now.',
      demoOrAuthMessage:
        'Sign in with your account to view live balance.',
      checkingMessage: 'Verifying PIN and fetching balance...',
      biometricCheckingMessage: 'Verifying biometrics and fetching balance...',
      noAccountSelectedError: 'Please add or select an account first in Manage Accounts.',
    },
    sendMoney: {
      screenTitle: 'Send Money',
      simulatedUpiBanner:
        'Note: Payments are recorded in SwarPay without live bank settlement.',
      backendLimitNote:
        'Send money using Contacts, Mobile Number, or UPI ID.',
      recipientMethodLabel: 'Choose Recipient Method',
      methodContacts: 'Contacts',
      methodMobile: 'Mobile',
      methodUpi: 'UPI ID',
      pickFromContactsBtn: 'Choose from Phone Contacts',
      contactsDeniedError:
        'Contacts permission was denied. Please grant permission or enter the mobile number / UPI ID manually.',
      contactsUnavailableWeb:
        'Phone contact picker is available on mobile devices. Please enter mobile number or UPI ID below.',
      contactsEmpty: 'No contacts with phone numbers were found on this device.',
      chooseContactTitle: 'Select a Contact',
      selectedRecipientLabel: 'Selected Recipient',
      mobileInputLabel: 'Recipient Mobile Number',
      mobileInputPlaceholder: 'Enter 10-digit mobile number',
      upiInputLabel: 'Recipient UPI ID',
      upiInputPlaceholder: 'e.g. shop@swarpay',
      amountLabel: 'Amount (₹)',
      amountPlaceholder: 'Enter amount (e.g. 250)',
      noteLabel: 'Note (Optional)',
      notePlaceholder: 'Payment note',
      reviewButton: 'Review Payment',
      reviewCardTitle: 'Review Payment Details',
      sourceAccountLabel: 'Source Bank Account',
      recipientSummaryLabel: 'Recipient',
      amountSummaryLabel: 'Amount',
      noteSummaryLabel: 'Note',
      defaultNote: 'Payment',
      pinConfirmLabel: 'Enter UPI PIN to Confirm',
      readDetailsAloud: 'Read Payment Details Aloud',
      confirmAndPayButton: 'Confirm & Pay',
      editDetailsButton: 'Edit Details',
      viewHistoryButton: 'View Transaction History',
      paymentSuccessTitle: 'Payment Successful',
      paymentFailedTitle: 'Payment Failed',
      transactionPendingTitle: 'Transaction Pending',
      pendingFollowupNotice: 'Please check Transaction History for updates.',
      processingMessage: 'Verifying authorization and processing payment...',
      demoBlockedError:
        'Please sign in with your account to complete payments.',
      pinVerificationPendingError:
        'Authorization could not be verified. Please check your UPI PIN and try again.',
      transferFailedError: 'Unable to complete the payment. Please try again.',
      recipientVerifiedPrefix: 'Verified SwarPay recipient',
      externalUpiBadge: 'External UPI Recipient',
      externalUpiNotice: 'External UPI recipient outside SwarPay.',
      externalUpiBlockedSubmit: 'Unable to complete this transfer right now.',
      alreadyProcessedNotice:
        'This payment has already been processed.',
      unverifiedRecipientError:
        'We could not verify this recipient. Please check the mobile number or UPI ID.',
      voiceFieldPrompt:
        'Choose recipient, enter amount and optional note. SwarPay will read back the summary before confirmation.',
    },
    history: {
      screenTitle: 'Transaction History',
      demoNotice:
        'Sign in with your account to view transaction history.',
      emptyState: 'No transactions found yet.',
      sentBadge: 'SENT',
      receivedBadge: 'RECEIVED',
      fromLabel: 'From',
      toLabel: 'To',
      noteLabel: 'Note',
      dateLabel: 'Date',
      statusLabel: 'Status',
      statusCompleted: 'Completed',
      statusRecorded: 'Recorded',
      statusPending: 'Pending',
      statusFailed: 'Failed',
      referenceLabel: 'Reference ID',
      refreshButton: 'Refresh History',
      detailTitle: 'Transaction Summary',
      speakSummaryButton: 'Speak Summary',
      closeDetailButton: 'Close',
      tapToInspectHint: 'Tap any transaction for full summary & voice readback',
      loadFailedError: 'Unable to load transaction history.',
    },
    business: {
      screenTitle: 'Business Summary',
      subtitle:
        'Daily Income, Expenses & Net Activity for Active Current Account',
      demoNotice:
        'Sign in with a Current Account to view business summary details.',
      notBusinessNotice:
        'Business Summary is available only when the currently selected account is a Current Account.',
      accessRestrictedTitle: 'Current Account Required',
      switchBusinessHint:
        'Savings Accounts do not show Business Summary. Switch to a Current Account in Manage Accounts.',
      openManageAccountsBtn: 'Switch / Manage Accounts',
      scopeBadgeDaily: 'Scope: Today’s Daily Summary (IST)',
      scopeBadge: 'Scope: Account Totals',
      dailyIncome: 'Today’s Income',
      dailyExpenses: 'Today’s Expenses',
      allTimeIncome: 'All-Time Income',
      allTimeExpenses: 'All-Time Expenses',
      netBalance: 'Net Activity',
      transactionCount: 'Transactions Today',
      txnsSuffix: 'txns',
      allTimeFootnote: 'Showing overall totals for this account.',
      refreshButton: 'Refresh Summary',
      readSummaryAloud: 'Speak Business Summary',
      askVoiceButton: 'Ask Business Question by Voice',
      askVoiceHint:
        'Try saying: "What is today’s business income?", "Tell me today’s expenses", or "How many transactions happened today?"',
      recentTransactionsTitle: 'Recent Business Transactions',
      emptyTransactions:
        'No successful business transactions recorded for this account today.',
      failedExcludedNote:
        'Failed and pending transactions are excluded from daily financial totals.',
      incomeBadge: 'Income',
      expenseBadge: 'Expense',
      transactionIdLabel: 'Txn ID',
      timeLabel: 'Time',
      typeLabel: 'Type',
      missingDescriptionFallback: 'Business transaction',
      loadFailedError: 'Unable to fetch business summary.',
      todaySpeechPrefix: 'Today’s business summary for',
    },
    qr: {
      screenTitle: 'Scan QR to Pay',
      description:
        'Point your camera at a PhonePe, Google Pay, Paytm, or standard UPI QR code to review recipient details safely.',
      frameInstruction: 'Place the QR code inside the frame.',
      scannerHintSubtext:
        'Supports PhonePe, Google Pay, Paytm, and standard UPI QR codes',
      torchOnBtn: 'Turn Flash On',
      torchOffBtn: 'Turn Flash Off',
      decodingLoader: 'Decoding and validating UPI QR code...',
      cameraUnavailable:
        'Live camera preview is unavailable on this device or browser. You can still test or paste a UPI QR payload below.',
      permissionDeniedActionHint:
        'Camera permission is required for live scanning. Enable permission below or choose a QR payload.',
      pickImageBtn: 'Scan QR from Image',
      imageScanWebUnsupported:
        'Scanning QR from a saved image requires the Android/iOS mobile app. Use live camera or manual QR input below.',
      imageScanNoQrFound: 'No valid QR code was detected in the chosen image.',
      scanAgainBtn: 'Scan Again',
      manualInputToggle: 'Manual / Emulator QR Input',
      permissionTitle: 'Camera Permission Status',
      permissionGranted: 'Camera access granted. Live QR scanner is active.',
      permissionDenied:
        'Camera access denied. Grant permission or validate a UPI QR payload below.',
      permissionUndetermined: 'Camera permission is required to scan QR codes.',
      requestPermissionBtn: 'Enable Camera Permission',
      scannerPlaceholderNote:
        'Live camera scanner is active on supported devices. You can also choose a gallery QR image or test payloads below.',
      testPayloadLabel: 'QR Payload to Validate',
      testPayloadPlaceholder: 'upi://pay?pa=shop@swarpay&pn=Kirana%20Store&am=150',
      parseQrButton: 'Validate & Open QR Details',
      sampleValidBtn: 'Try Valid UPI QR',
      sampleInvalidBtn: 'Try Invalid QR',
      invalidQrError:
        'Invalid QR code. Only valid UPI payment QR codes (upi://pay?pa=...) are accepted.',
      confirmedCardTitle: 'Verified Payment QR Recipient',
      merchantLabel: 'Recipient / Shop',
      upiLabel: 'UPI ID',
      phoneLabel: 'Mobile',
      presetAmountLabel: 'Preset Amount',
      confirmAndProceed: 'Confirm & Open Send Money',
      contractTitle: 'QR Scan & Pay Flow',
      step1: '1. Camera & Image Scan: Safe permission check and duplicate-scan lock',
      step2: '2. Strict UPI Validation: Reject non-UPI URLs, bad amounts, and invalid currencies',
      step3: '3. QR Account Details: Show only verified or encoded fields without inventing bank info',
      step4: '4. Explicit Pay Handoff: Navigate to Send Money with confirmation and PIN required',
      goToSendMoney: 'Go to Send Money Manually',
      readInstructionsAloud: 'Listen to QR Instructions',
      detailsScreenTitle: 'UPI Account Details',
      detailsSubtitle:
        'Verify the decoded UPI QR details below before choosing whether to send money.',
      payeeNameLabel: 'Payee / Name',
      qrTypeLabel: 'QR Type',
      amountLabel: 'Amount',
      currencyLabel: 'Currency',
      noteLabel: 'Transaction Note',
      merchantCategoryLabel: 'Merchant Category',
      providerHintLabel: 'QR App / Handle',
      statusLabel: 'Status',
      statusValidBadge: 'Valid UPI QR',
      notAvailableValue: 'Not available',
      notSpecifiedValue: 'Not specified',
      typePersonal: 'Savings Account',
      typeBusiness: 'Current Account',
      typeUnknown: 'Unknown',
      verificationOwnAccount:
        'Verified: Matches one of your linked SwarPay accounts.',
      verificationBackend:
        'Verified via authenticated SwarPay account matching.',
      verificationMerchantMetadata:
        'Verified via UPI merchant category code (MCC) encoded in the QR.',
      verificationUnknownNote:
        'Account type cannot be reliably verified from QR metadata alone. SwarPay never guesses Savings or Current from @handle alone.',
      privacyDisclosureNote:
        'Standard UPI QR codes do not contain bank account number, IFSC, bank name, or mobile number. Unverified fields are never invented.',
      sendMoneyAction: 'Send Money to this UPI ID',
      doneAction: 'Done / Back to Home',
      readDetailsAloud: 'Read UPI Details Aloud',
    },
    help: {
      screenTitle: 'Help & Support Chat',
      ruleBasedBadge:
        'Guided Help Assistant (Offline FAQ)',
      welcomeMessage:
        'Hello! Ask me how to scan QR codes, send money, check balance, or manage your accounts.',
      inputPlaceholder: 'Type your question here...',
      sendQuestionButton: 'Ask',
      micInputButton: 'Voice Input',
      micPendingNotice:
        'Ask using voice or tap a quick topic or type a question below.',
      quickPromptsTitle: 'Quick Help Topics',
      openTutorialButton: 'Open Step-by-Step Tutorial',
      speakLastAnswer: 'Speak Answer',
      openModulePrefix: 'Open',
      quickTopics: [
        {
          id: 'qr',
          question: 'How do I pay by scanning a QR code?',
          answer:
            'Tap the large Scan QR card on Home, point the camera at the shop QR code, verify the shop name, enter the amount, and confirm with your PIN.',
          route: 'ScanQR',
          actionLabel: 'Open Scan QR',
        },
        {
          id: 'send',
          question: 'How do I send money to a mobile number?',
          answer:
            'Tap Send Money, choose Contacts or Mobile, enter the amount, listen to the payment summary readback, and confirm with your secret PIN.',
          route: 'SendMoney',
          actionLabel: 'Open Send Money',
        },
        {
          id: 'balance',
          question: 'Why is my balance hidden?',
          answer:
            'Your balance stays hidden by default so others nearby cannot see it. Open Check Balance and tap Reveal Balance to check it safely.',
          route: 'Balance',
          actionLabel: 'Open Check Balance',
        },
        {
          id: 'accounts',
          question: 'How do I switch between Savings and Current accounts?',
          answer:
            'Open Manage Accounts from Home to add accounts or select which account is active. Business Summary appears whenever a Current Account is selected.',
          route: 'ManageAccounts',
          actionLabel: 'Open Manage Accounts',
        },
        {
          id: 'history',
          question: 'How do I view past transactions?',
          answer:
            'Open Transaction History from Home to see payments sent and received. Tap any item to read or listen to its summary.',
          route: 'TransactionHistory',
          actionLabel: 'Open Transaction History',
        },
        {
          id: 'business',
          question: 'How do I view my Business Summary?',
          answer:
            'First select a Business account in Manage Accounts, then tap Business Summary on Home or ask for today’s business summary.',
          route: 'BusinessSummary',
          actionLabel: 'Open Business Summary',
        },
        {
          id: 'voice',
          question: 'How do I use Telugu or English voice commands?',
          answer:
            'Tap Voice Assistant on Home or the microphone button on any input field, speak clearly, and confirm before any payment.',
          route: 'VoiceAssistant',
          actionLabel: 'Open Voice Assistant',
        },
      ],
    },
    voice: {
      screenTitle: 'Telugu & English Voice Assistant',
      subtitle:
        'BHASHINI & Web Speech Recognition + Rule-Based Intent Navigation',
      targetsTitle: 'Supported Voice Commands & Navigation Targets',
      targetsHint:
        'Say any Telugu or English command below or tap a target to navigate:',
      helpTitle: 'Voice Help',
      helpBody:
        'Tap the microphone button and speak in Telugu or English. If speech is unclear, SwarPay will ask you to repeat before acting.',
      speakCommandsButton: 'Speak Available Commands',
      tapToSpeakCommand: 'Tap Mic & Speak Command',
      listeningLabel: 'Listening... Tap to Stop',
      processingLabel: 'Processing speech...',
      tapToStopLabel: 'Stop Listening',
      retryVoiceLabel: 'Retry Voice',
      heardPrefix: 'Recognized',
      openingPrefix: 'Opening',
      unknownCommandPrompt:
        'Sorry, I could not clearly match that command. Please repeat clearly.',
      businessAccountRequiredSpeech:
        'Business Summary is available only for Business accounts. Opening Manage Accounts so you can select or add one.',
      languageChangedSpeech: 'Language switched to English.',
      accountSwitchedSpeech: 'Active account switched.',
      accountNotFoundSpeech:
        'No matching Personal or Business account was found. Opening Manage Accounts.',
      ttsUnavailableNotice:
        'A native Telugu voice was not detected on this device; visual text and fallback speech are shown.',
      voiceConfirmTitle: 'Confirm Voice Input',
      voiceConfirmUseBtn: 'Confirm & Fill',
      voiceConfirmRetryBtn: 'Speak Again',
      invalidVoiceFieldValue:
        'Could not understand a valid value for this field. Please try again or use the keyboard.',
      testCommandLabel: 'Or Type / Test a Voice Command Phrase',
      testCommandPlaceholder: 'e.g. నా బ్యాలెన్స్ ఎంత? or Today’s business summary',
      runCommandButton: 'Run Voice Command',
      changeLanguageLabel: 'Switch Language',
      selectAccountLabel: 'Select Account',
      sendMoneyMissingRecipient:
        'Recipient name noted. Please enter or pick the recipient mobile number or UPI ID before confirming.',
      sendMoneyMissingAmount:
        'Please enter or speak the payment amount before reviewing.',
      sendMoneyVoiceConfirmAsk:
        'Please review the recipient and amount, tap Review Payment, and confirm with your PIN.',
    },
    profile: {
      screenTitle: 'My Profile',
      demoProfileLabel: 'Preview Profile',
      authProfileLabel: 'Verified Profile',
      demoNotice:
        'Sign in with your account to load profile details.',
      mobileLabel: 'Mobile Number',
      activeAccountLabel: 'Active Account',
      availableTypesLabel: 'Available Account Types',
      allAccountsLabel: 'Linked Accounts',
      manageAccountsButton: 'Manage Bank Accounts',
      replayTutorialButton: 'Replay Guided Tutorial',
      refreshButton: 'Refresh Profile',
      readProfileAloud: 'Read Profile Aloud',
      loadFailedError: 'Failed to load profile from backend.',
    },
    settings: {
      screenTitle: 'Settings',
      languageLabel: 'App Language (తెలుగు / English)',
      openProfileButton: 'Open Profile',
      openHelpButton: 'Open Help & Voice Support',
      openTutorialButton: 'Open Guided Tutorial',
      readSettingsAloud: 'Read Settings Aloud',
      aboutTitle: 'About SwarPay',
      aboutProjectLabel: 'Project Title',
      aboutProjectValue:
        'Voice-First UPI Assistant for Illiterate and Low-Literacy Users',
      aboutDisclosure:
        'Accounts and balances are managed in the SwarPay practice environment.',
    },
    biometrics: {
      sectionTitle: 'Biometric Authentication',
      enableButton: 'Enable Fingerprint / Face Login',
      disableButton: 'Disable Biometric Login',
      enabledStatus: 'Biometric login & payment authorization enabled',
      disabledStatus: 'Biometric authentication is disabled',
      unavailableNotice:
        'Biometric hardware is unavailable or not enrolled on this device. Mobile & PIN remains active.',
      loginButton: 'Login with Fingerprint / Face ID',
      loginPrompt: 'Verify your fingerprint or face to sign in to SwarPay',
      enrollPrompt: 'Confirm your fingerprint or face to link biometrics',
      balancePrompt: 'Verify your fingerprint or face to view your balance',
      payPrompt: 'Confirm fingerprint or face to authorize payment',
      enterPinToEnable: 'Enter your 4 or 6 digit PIN to enable biometric login',
      authMethodLabel: 'Choose Authorization Method',
      payWithBiometricsBtn: 'Pay using Biometrics',
      payWithPinBtn: 'Pay using UPI PIN',
      checkWithBiometricsBtn: 'Check using Biometrics',
      checkWithPinBtn: 'Check using UPI PIN',
      cancelledOrFailed:
        'Biometric verification was cancelled or failed. You can use your PIN instead.',
      notEnrolledHint:
        'Biometric login is not set up yet. Log in with Mobile & PIN and enable biometrics in Settings.',
      enrollSuccess: 'Biometric authentication enabled on this device.',
      disableSuccess: 'Biometric authentication has been disabled.',
      fallbackToPinHint: 'Use UPI PIN below if biometrics fail or are unavailable.',
    },
    errors: {
      invalidCredentials: 'Incorrect mobile number or PIN. Please try again.',
      invalidPin: 'Incorrect UPI PIN. Please try again.',
      mobileAlreadyRegistered:
        'This mobile number is already registered. Please log in.',
      upiAlreadyLinked: 'This UPI ID is already linked to another account.',
      insufficientBalance: 'Your balance is insufficient.',
      sameAccountTransfer: 'You cannot transfer money to the same account.',
      recipientNotFound:
        'Recipient details could not be verified. Please try again.',
      biometricFailed:
        'Biometric verification failed. Please use your PIN instead.',
      biometricNotEnabled:
        'Biometric authentication is not enabled for this account.',
      networkError: 'Please check your internet connection.',
      requestTimeout: 'The request timed out. Please try again.',
      sessionExpired: 'Your session has expired. Please sign in again.',
      businessAccountRequired:
        'Business Summary is available only for Current Accounts.',
      accountNotFound:
        'Selected account was not found. Please check Manage Accounts.',
      duplicateTransferRef:
        'This payment reference was already used for another transfer.',
      serverError:
        'Service is temporarily unavailable. Please try again later.',
      genericRequestFailed: 'Unable to complete the request. Please try again.',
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
      qrDetails: 'UPI QR Details',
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
      appTagline: 'తక్కువ అక్షరాస్యత గల వినియోగదారుల కోసం వాయిస్ UPI సహాయకుడు',
      backToHome: 'హోమ్‌కు వెళ్ళండి',
      back: 'వెనుకకు',
      cancel: 'రద్దు చేయండి',
      confirm: 'నిర్ధారించండి',
      retry: 'మళ్ళీ ప్రయత్నించండి',
      loading: 'దయచేసి వేచి ఉండండి...',
      save: 'సేవ్ చేయండి',
      delete: 'తొలగించండి',
      edit: 'సవరించండి',
      personal: 'పొదుపు ఖాతా (Savings)',
      business: 'కరెంట్ ఖాతా (Current)',
      english: 'English',
      telugu: 'తెలుగు',
      logout: 'లాగౌట్',
      demoModeBanner:
        'ప్రివ్యూ మోడ్: అన్ని సేవల కోసం మీ ఖాతాతో లాగిన్ అవ్వండి.',
      listenInstructions: 'సూచనలు వినండి',
      speaking: 'మాట్లాడుతోంది...',
      stopVoice: 'మాట ఆపండి',
      voiceInputSoon:
        'వాయిస్‌తో మాట్లాడటానికి మైక్రోఫోన్ బటన్ నొక్కండి, లేదా కీబోర్డ్ ద్వారా టైప్ చేయండి.',
      apiNotConfiguredError:
        'సేవ తాత్కాలికంగా అందుబాటులో లేదు. దయచేసి కొద్దిసేపటి తర్వాత ప్రయత్నించండి.',
      serverUnreachableError:
        'ప్రస్తుతం కనెక్ట్ కాలేకపోయాము. దయచేసి మళ్ళీ ప్రయత్నించండి.',
      unexpectedError: 'ఏదో లోపం జరిగింది. దయచేసి మళ్ళీ ప్రయత్నించండి.',
      teluguTtsMissing:
        'ఈ పరికరంలో తెలుగు వాయిస్ ప్యాక్ లేదు. దయచేసి Android Text-to-Speech సెట్టింగ్స్‌లో తెలుగు (India) ఇన్‌స్టాల్ చేయండి.',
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
      demoPreviewButton: 'యాప్ ప్రివ్యూ చూడండి',
      demoPreviewHint:
        'లాగిన్ కాకముందే స్వర్‌పే స్క్రీన్లను చూడండి.',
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
      verifyingLogin: 'లాగిన్ అవుతోంది...',
      loginSuccessTitle: 'లాగిన్ విజయవంతమైంది',
      loginSuccessMessage: 'మీరు స్వర్‌పేలోకి లాగిన్ అయ్యారు.',
      loginSuccessSpeech: 'లాగిన్ విజయవంతమైంది. స్వర్‌పేకు తిరిగి స్వాగతం.',
      newUserLinkPrefix: 'స్వర్‌పేకు కొత్తవారా?',
      newUserLinkAction: 'ఇక్కడ రిజిస్టర్ అవ్వండి',
      registerTitle: 'స్వర్‌పే ఖాతా సృష్టించండి',
      registerSubtitle:
        'మీ వివరాలు, రహస్య పిన్ మరియు మొదటి బ్యాంకు ఖాతా వివరాలు నమోదు చేయండి.',
      fullNameLabel: 'పూర్తి పేరు',
      fullNamePlaceholder: 'మీ పూర్తి పేరు నమోదు చేయండి',
      createPinLabel: 'కొత్త పిన్ సృష్టించండి',
      createPinPlaceholder: '4 లేదా 6 అంకెల పిన్',
      confirmPinLabel: 'పిన్ నిర్ధారించండి',
      confirmPinPlaceholder: 'పిన్ మళ్ళీ నమోదు చేయండి',
      initialAccountSectionTitle: 'మొదటి బ్యాంకు ఖాతా వివరాలు',
      initialAccountSectionHint:
        'మీ ఖాతా వివరాలు నమోదు చేసి పొదుపు లేదా కరెంట్ ఖాతా ఎంచుకోండి. నిజమైన బ్యాంకు నంబర్లు ఇవ్వకండి.',
      accountNameLabel: 'ఖాతా పేరు',
      accountNamePlaceholder: 'ఉదా: నా పొదుపు ఖాతా లేదా కిరాణా షాప్',
      accountTypeLabel: 'ఖాతా రకం',
      simulatedAccNumberLabel: 'బ్యాంకు ఖాతా గుర్తింపు నంబర్',
      simulatedAccNumberPlaceholder: '8–12 అంకెల ఖాతా నంబర్ నమోదు చేయండి',
      speakLastFourBtn: 'చివరి 4 అంకెలు వినండి',
      mockUpiLabel: 'UPI ID (ఐచ్ఛికం)',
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
        'మీ పూర్తి పేరు, మొబైల్ నంబర్ మరియు పిన్ నమోదు చేయండి. తర్వాత మీ బ్యాంకును ఎంచుకుని, ఖాతా నంబర్ మరియు పొదుపు లేదా కరెంట్ ఖాతా రకం ఎంచుకోండి.',
      showLabel: 'చూపించు',
      hideLabel: 'దాచు',
      loginFailedError: 'లాగిన్ పూర్తి కాలేదు. దయచేసి మళ్ళీ ప్రయత్నించండి.',
      registerFailedError: 'రిజిస్ట్రేషన్ పూర్తి కాలేదు. దయచేసి మళ్ళీ ప్రయత్నించండి.',
      mobilePinMismatchError:
        'దయచేసి మీ మొబైల్ నంబర్ మరియు పిన్‌ను సరిచూసి మళ్ళీ ప్రయత్నించండి.',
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
        'దయచేసి కనీసం 4 అంకెల బ్యాంకు ఖాతా నంబర్ నమోదు చేయండి.',
      invalidAmount: 'సున్నా కంటే ఎక్కువ సరైన మొత్తం నమోదు చేయండి.',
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
            'స్వర్‌పే అనేది తెలుగు మరియు ఇంగ్లీష్ వాయిస్ సహాయంతో సులభంగా చెల్లింపులు చేయడానికి రూపొందించిన యాప్.',
          voiceText:
            'మొదటి దశ. స్వర్‌పేకు స్వాగతం. తెలుగు మరియు ఇంగ్లీష్ వాయిస్ సహాయంతో మీరు సులభంగా చెల్లింపులు చేయవచ్చు.',
          highlightTip: 'ప్రతి స్క్రీన్‌లో పెద్ద బటన్లు మరియు వాయిస్ సూచనలు ఉంటాయి.',
        },
        {
          title: 'లాగిన్ & ఖాతాల నిర్వహణ',
          description:
            'మీ మొబైల్ నంబర్ మరియు రహస్య పిన్‌తో సురక్షితంగా లాగిన్ అవ్వండి. వ్యక్తిగత మరియు వ్యాపార ఖాతాలను జతచేసి మార్చుకోండి.',
          voiceText:
            'రెండవ దశ. మొబైల్ నంబర్ మరియు పిన్‌తో లాగిన్ అవ్వండి. ఖాతాల నిర్వహణలో వ్యక్తిగత మరియు వ్యాపార ఖాతాలను మార్చుకోవచ్చు.',
          highlightTip: 'వ్యాపార ఖాతా ఎంచుకున్నప్పుడే వ్యాపార సారాంశం కనిపిస్తుంది.',
        },
        {
          title: 'భాష ఎంపిక',
          description:
            'హోమ్ స్క్రీన్ పైభాగం కుడివైపున ఉన్న తెలుగు / ఇంగ్లీష్ బటన్ నొక్కి ఎప్పుడైనా భాష మరియు వాయిస్ మార్చుకోండి.',
          voiceText:
            'మూడవ దశ. హోమ్ పైభాగంలో ఉన్న భాష బటన్‌తో తెలుగు మరియు ఇంగ్లీష్ ఎప్పుడైనా మార్చుకోవచ్చు.',
          highlightTip: 'మీరు ఎంచుకున్న భాష యాప్ మళ్ళీ తెరిచినప్పుడు కూడా ఉంటుంది.',
        },
        {
          title: 'QR స్కాన్ & చెల్లింపు',
          description:
            'హోమ్ పైభాగంలో ఉన్న పెద్ద QR స్కాన్ కార్డు నొక్కి, షాప్ QR కోడ్ స్కాన్ చేసి, పేరు సరిచూసి పిన్‌తో చెల్లించండి.',
          voiceText:
            'నాలుగవ దశ. హోమ్ పైనున్న QR స్కాన్ నొక్కి, స్వీకర్త పేరు సరిచూసి పిన్‌తో చెల్లించండి.',
          highlightTip: 'చెల్లని QR కోడ్‌లను స్వర్‌పే వెంటనే తిరస్కరిస్తుంది.',
        },
        {
          title: 'డబ్బు పంపండి',
          description:
            'కాంటాక్ట్స్, మొబైల్ నంబర్ లేదా UPI ID ద్వారా డబ్బు పంపండి. పిన్ ఇచ్చే ముందు పేరు మరియు మొత్తం వినిపించబడతాయి.',
          voiceText:
            'ఐదవ దశ. డబ్బు పంపండి తెరిచి కాంటాక్ట్, మొబైల్ లేదా UPI ద్వారా పంపండి. పిన్ ఎప్పుడూ బయటకు చెప్పబడదు.',
          highlightTip: 'మీ రహస్య పిన్ ఎప్పటికీ వాయిస్‌లో చదవబడదు.',
        },
        {
          title: 'బ్యాలెన్స్ విచారణ',
          description:
            'భద్రత కోసం మీ బ్యాలెన్స్ దాచబడి ఉంటుంది. ఖాతా ఎంచుకుని, పిన్ నిర్ధారించి బ్యాలెన్స్ చూపించు నొక్కితేనే కనిపిస్తుంది.',
          voiceText:
            'ఆరవ దశ. భద్రత కోసం మీ బ్యాలెన్స్ దాచి ఉంచబడుతుంది. పిన్ నిర్ధారించి బటన్ నొక్కినప్పుడే కనిపిస్తుంది.',
          highlightTip: 'పక్కన ఉన్నవారికి మీ బ్యాలెన్స్ కనిపించకుండా ఉంటుంది.',
        },
        {
          title: 'లావాదేవీల చరిత్ర',
          description:
            'పంపిన మరియు వచ్చిన చెల్లింపులను లావాదేవీల చరిత్రలో చూడండి. ఏదైనా చెల్లింపుపై నొక్కి పూర్తి సారాంశం వినండి.',
          voiceText:
            'ఏడవ దశ. లావాదేవీల చరిత్రలో పాత చెల్లింపులు చూడవచ్చు. ఏదైనా చెల్లింపుపై నొక్కి సారాంశం వినవచ్చు.',
          highlightTip: 'ఆకుపచ్చ రంగు వచ్చిన డబ్బును, ఎరుపు రంగు పంపిన డబ్బును చూపిస్తుంది.',
        },
        {
          title: 'సహాయం మరియు మార్గదర్శి',
          description:
            'సహాయం తెరిచి టైప్ చేసి లేదా వాయిస్ ద్వారా ప్రశ్నలు అడగండి, సమాధానాలు వినండి, లేదా ఈ మార్గదర్శిని మళ్ళీ చూడండి.',
          voiceText:
            'ఎనిమిదవ దశ. సందేహాలకు సహాయం తెరవండి లేదా మార్గదర్శిని మళ్ళీ ప్రారంభించండి.',
          highlightTip: 'హోమ్ మరియు ప్రొఫైల్ నుండి ఎప్పుడైనా మళ్ళీ చూడవచ్చు.',
        },
      ],
    },
    home: {
      welcomePrefix: 'నమస్కారం',
      guestName: 'స్వర్‌పే అతిథి',
      activeAccountPrefix: 'ప్రస్తుత ఖాతా',
      availableBalanceLabel: 'అందుబాటులో ఉన్న బ్యాలెన్స్',
      tapToSwitchAccount: 'ఖాతా మార్చడానికి నొక్కండి',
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
        'భారతీయ బ్యాంకు ఖాతాలను జతచేసి పొదుపు (Savings) లేదా కరెంట్ (Current) ఖాతాను ఎంచుకోండి.',
      activeBadge: 'చురుకుగా ఉంది',
      selectButton: 'ఎంచుకోండి',
      detailsButton: 'వివరాలు',
      removeButton: 'తొలగించండి',
      addAccountTitle: 'బ్యాంకు ఖాతా జతచేయండి',
      addAccountButton: 'ఖాతా జతచేయండి',
      confirmRemoveTitle: 'ఖాతా తొలగించాలా?',
      confirmRemoveMessage:
        'మీరు ఈ ఖాతాను ఖచ్చితంగా తొలగించాలనుకుంటున్నారా?',
      detailsModalTitle: 'ఖాతా వివరాలు',
      detailsNameLabel: 'ఖాతా పేరు',
      detailsBankLabel: 'బ్యాంకు పేరు',
      detailsHolderLabel: 'ఖాతాదారుని పేరు',
      detailsTypeLabel: 'ఖాతా రకం',
      detailsNumberLabel: 'దాచిన ఖాతా నంబర్',
      detailsUpiLabel: 'UPI ID',
      detailsBalanceLabel: 'అందుబాటులో ఉన్న బ్యాలెన్స్',
      detailsStatusLabel: 'యాజమాన్యం & స్థితి',
      emptyList: 'ఇంకా ఏ ఖాతా జతచేయబడలేదు. క్రింద జతచేయండి.',
      voiceSummaryPrefix: 'ప్రస్తుతం ఎంచుకున్న ఖాతా',
      readAccountsAloud: 'ప్రస్తుత ఖాతా వివరాలు వినండి',
      ownerIsolatedNotice: 'మీ సైన్-ఇన్ చేసిన ప్రొఫైల్‌కు చెందినది',
      selectBankTitle: 'మీ బ్యాంకును ఎంచుకోండి',
      selectBankSubtitle: 'భారతీయ బ్యాంకులలో ఎంచుకోండి లేదా పేరుతో వెతకండి',
      selectBankLabel: 'బ్యాంకు పేరు',
      selectBankPlaceholder: 'బ్యాంకు ఎంచుకోవడానికి నొక్కండి',
      searchBankPlaceholder: 'బ్యాంకు పేరు వెతకండి (ఉదా: SBI, HDFC, ICICI)',
      noBanksFound: 'సరిపోయే బ్యాంకు కనిపించలేదు. Other Banks ఎంచుకోండి.',
      otherBanksLabel: 'ఇతర బ్యాంకులు (Other Banks)',
      customBankNameLabel: 'బ్యాంకు పేరు నమోదు చేయండి',
      customBankNamePlaceholder: 'ఉదా: గ్రామీణ బ్యాంకు పేరు',
      accountHolderLabel: 'ఖాతాదారుని పూర్తి పేరు',
      accountHolderPlaceholder: 'ఖాతాదారుని పూర్తి పేరు నమోదు చేయండి',
      openingBalanceLabel: 'ప్రారంభ బ్యాలెన్స్',
      bankNameRequired: 'దయచేసి బ్యాంకు పేరును ఎంచుకోండి లేదా నమోదు చేయండి.',
      accountHolderRequired: 'దయచేసి ఖాతాదారుని పేరును నమోదు చేయండి.',
    },
    balance: {
      screenTitle: 'బ్యాలెన్స్ చూడండి',
      subtitle: 'గోప్యత కోసం మీ బ్యాలెన్స్ సాధారణంగా దాచబడి ఉంటుంది.',
      selectAccountLabel: 'ఖాతా ఎంచుకోండి',
      accountBalanceLabel: 'ఖాతా బ్యాలెన్స్',
      hiddenValue: '₹ ••••••',
      unavailableValue: 'అందుబాటులో లేదు',
      pinInputLabel: 'UPI పిన్',
      enterPinPrompt: 'బ్యాలెన్స్ చూడటానికి మీ UPI పిన్ లేదా బయోమెట్రిక్స్‌తో నిర్ధారించండి',
      revealButton: 'UPI పిన్ నిర్ధారించి బ్యాలెన్స్ చూడండి',
      hideButton: 'బ్యాలెన్స్ దాచండి',
      speakBalanceButton: 'బ్యాలెన్స్ వాయిస్‌లో వినండి',
      balanceSpeechPrefix: 'ఎంచుకున్న ఖాతా బ్యాలెన్స్',
      pendingMessage:
        'ప్రస్తుతం మీ పిన్ నిర్ధారించి ఖాతా బ్యాలెన్స్ పొందలేకపోయాము.',
      demoOrAuthMessage:
        'బ్యాలెన్స్ చూడటానికి మీ ఖాతాతో లాగిన్ అవ్వండి.',
      checkingMessage: 'పిన్ నిర్ధారించి బ్యాలెన్స్ తెస్తోంది...',
      biometricCheckingMessage: 'బయోమెట్రిక్ నిర్ధారించి బ్యాలెన్స్ తెస్తోంది...',
      noAccountSelectedError: 'దయచేసి ముందుగా ఖాతాల నిర్వహణలో ఒక ఖాతాను ఎంచుకోండి.',
    },
    sendMoney: {
      screenTitle: 'డబ్బు పంపండి',
      simulatedUpiBanner:
        'గమనిక: చెల్లింపులు ప్రత్యక్ష బ్యాంకు సెటిల్‌మెంట్ లేకుండా స్వర్‌పేలో మాత్రమే నమోదవుతాయి.',
      backendLimitNote:
        'కాంటాక్ట్స్, మొబైల్ నంబర్ లేదా UPI ID ద్వారా డబ్బు పంపండి.',
      recipientMethodLabel: 'స్వీకర్త విధానాన్ని ఎంచుకోండి',
      methodContacts: 'కాంటాక్ట్స్',
      methodMobile: 'మొబైల్',
      methodUpi: 'UPI ID',
      pickFromContactsBtn: 'ఫోన్ కాంటాక్ట్స్ నుండి ఎంచుకోండి',
      contactsDeniedError:
        'కాంటాక్ట్స్ అనుమతి నిరాకరించబడింది. దయచేసి అనుమతి ఇవ్వండి లేదా నంబర్ టైప్ చేయండి.',
      contactsUnavailableWeb:
        'ఫోన్ కాంటాక్ట్స్ మొబైల్ యాప్‌లో మాత్రమే పనిచేస్తాయి. క్రింద మొబైల్ లేదా UPI ID నమోదు చేయండి.',
      contactsEmpty: 'ఫోన్ నంబర్లు ఉన్న కాంటాక్ట్స్ కనుగొనబడలేదు.',
      chooseContactTitle: 'కాంటాక్ట్ ఎంచుకోండి',
      selectedRecipientLabel: 'ఎంచుకున్న స్వీకర్త',
      mobileInputLabel: 'స్వీకర్త మొబైల్ నంబర్',
      mobileInputPlaceholder: '10 అంకెల మొబైల్ నంబర్',
      upiInputLabel: 'స్వీకర్త UPI ID',
      upiInputPlaceholder: 'ఉదా: shop@swarpay',
      amountLabel: 'మొత్తం (₹)',
      amountPlaceholder: 'మొత్తం నమోదు చేయండి (ఉదా: 250)',
      noteLabel: 'గమనిక (ఐచ్ఛికం)',
      notePlaceholder: 'చెల్లింపు వివరాలు',
      reviewButton: 'వివరాలు పరిశీలించండి',
      reviewCardTitle: 'చెల్లింపు వివరాలు పరిశీలించండి',
      sourceAccountLabel: 'పంపే బ్యాంకు ఖాతా',
      recipientSummaryLabel: 'స్వీకర్త',
      amountSummaryLabel: 'మొత్తం',
      noteSummaryLabel: 'గమనిక',
      defaultNote: 'చెల్లింపు',
      pinConfirmLabel: 'నిర్ధారించడానికి UPI పిన్ నమోదు చేయండి',
      readDetailsAloud: 'చెల్లింపు వివరాలు వినండి',
      confirmAndPayButton: 'నిర్ధారించి చెల్లించండి',
      editDetailsButton: 'వివరాలు మార్చండి',
      viewHistoryButton: 'లావాదేవీల చరిత్ర చూడండి',
      paymentSuccessTitle: 'చెల్లింపు విజయవంతమైంది',
      paymentFailedTitle: 'చెల్లింపు విఫలమైంది',
      transactionPendingTitle: 'లావాదేవీ పెండింగ్‌లో ఉంది',
      pendingFollowupNotice: 'తాజా స్థితి కోసం లావాదేవీల చరిత్రను తనిఖీ చేయండి.',
      processingMessage: 'నిర్ధారణ తనిఖీ చేసి చెల్లింపు పంపుతోంది...',
      demoBlockedError:
        'చెల్లింపులు పూర్తి చేయడానికి దయచేసి మీ ఖాతాతో లాగిన్ అవ్వండి.',
      pinVerificationPendingError:
        'మీ UPI పిన్ నిర్ధారణ పూర్తి కాలేదు. దయచేసి మళ్ళీ ప్రయత్నించండి.',
      transferFailedError: 'చెల్లింపు పూర్తి కాలేదు. దయచేసి మళ్ళీ ప్రయత్నించండి.',
      recipientVerifiedPrefix: 'ధృవీకరించిన స్వర్‌పే స్వీకర్త',
      externalUpiBadge: 'బయటి UPI స్వీకర్త',
      externalUpiNotice: 'స్వర్‌పే బయట ఉన్న UPI స్వీకర్త.',
      externalUpiBlockedSubmit: 'ప్రస్తుతం ఈ బదిలీ పూర్తి కాలేదు.',
      alreadyProcessedNotice:
        'ఈ చెల్లింపు ఇప్పటికే ప్రాసెస్ చేయబడింది.',
      unverifiedRecipientError:
        'ఈ స్వీకర్తను నిర్ధారించలేకపోయాము. దయచేసి మొబైల్ నంబర్ లేదా UPI ID సరిచూసుకోండి.',
      voiceFieldPrompt:
        'స్వీకర్త, మొత్తం మరియు గమనిక నమోదు చేయండి. నిర్ధారించే ముందు వివరాలు వినిపించబడతాయి.',
    },
    history: {
      screenTitle: 'లావాదేవీల చరిత్ర',
      demoNotice:
        'లావాదేవీల చరిత్ర చూడటానికి మీ ఖాతాతో లాగిన్ అవ్వండి.',
      emptyState: 'ఇంకా ఏ లావాదేవీలు లేవు.',
      sentBadge: 'పంపినది',
      receivedBadge: 'వచ్చినది',
      fromLabel: 'నుండి',
      toLabel: 'కు',
      noteLabel: 'గమనిక',
      dateLabel: 'తేదీ',
      statusLabel: 'స్థితి',
      statusCompleted: 'పూర్తయింది',
      statusRecorded: 'నమోదు చేయబడింది',
      statusPending: 'పెండింగ్',
      statusFailed: 'విఫలమైంది',
      referenceLabel: 'రిఫరెన్స్ ID',
      refreshButton: 'మళ్ళీ లోడ్ చేయండి',
      detailTitle: 'లావాదేవీ సారాంశం',
      speakSummaryButton: 'సారాంశం వినండి',
      closeDetailButton: 'మూసివేయండి',
      tapToInspectHint: 'పూర్తి వివరాలు & వాయిస్ కోసం ఏదైనా లావాదేవీపై నొక్కండి',
      loadFailedError: 'లావాదేవీల చరిత్ర లోడ్ కాలేదు.',
    },
    business: {
      screenTitle: 'వ్యాపార సారాంశం',
      subtitle: 'ప్రస్తుత కరెంట్ ఖాతా యొక్క రోజువారీ ఆదాయం & ఖర్చులు',
      demoNotice:
        'వ్యాపార సారాంశం చూడటానికి కరెంట్ ఖాతాతో లాగిన్ అవ్వండి.',
      notBusinessNotice:
        'ప్రస్తుతం ఎంచుకున్న ఖాతా కరెంట్ ఖాతా అయినప్పుడు మాత్రమే వ్యాపార సారాంశం కనిపిస్తుంది.',
      accessRestrictedTitle: 'కరెంట్ ఖాతా అవసరం',
      switchBusinessHint:
        'పొదుపు ఖాతాలో వ్యాపార డ్యాష్‌బోర్డ్ కనిపించదు. ఖాతాల నిర్వహణలో కరెంట్ ఖాతాను ఎంచుకోండి.',
      openManageAccountsBtn: 'ఖాతాలు మార్చండి / నిర్వహించండి',
      scopeBadgeDaily: 'పరిధి: ఈరోజు రోజువారీ సారాంశం (IST)',
      scopeBadge: 'పరిధి: ఖాతా మొత్తం లెక్కలు',
      dailyIncome: 'ఈరోజు ఆదాయం',
      dailyExpenses: 'ఈరోజు ఖర్చులు',
      allTimeIncome: 'మొత్తం ఆదాయం',
      allTimeExpenses: 'మొత్తం ఖర్చులు',
      netBalance: 'నికర లావాదేవీలు',
      transactionCount: 'ఈరోజు లావాదేవీలు',
      txnsSuffix: 'లావాదేవీలు',
      allTimeFootnote: 'ఈ ఖాతా మొత్తం లావాదేవీల లెక్కలు చూపబడుతున్నాయి.',
      refreshButton: 'మళ్ళీ లోడ్ చేయండి',
      readSummaryAloud: 'వ్యాపార సారాంశం వినండి',
      askVoiceButton: 'వాయిస్‌తో వ్యాపార ప్రశ్న అడగండి',
      askVoiceHint:
        'ఉదాహరణకు అడగండి: "ఈరోజు వ్యాపార ఆదాయం ఎంత?", "ఈరోజు ఖర్చులు ఎంత?", లేదా "ఈరోజు ఎన్ని లావాదేవీలు జరిగాయి?"',
      recentTransactionsTitle: 'ఇటీవలి వ్యాపార లావాదేవీలు',
      emptyTransactions:
        'ఈ వ్యాపార ఖాతాలో ఈరోజు పూర్తయిన లావాదేవీలు ఇంకా లేవు.',
      failedExcludedNote:
        'విఫలమైన మరియు పెండింగ్ లావాదేవీలు రోజువారీ లెక్కలలో కలపబడవు.',
      incomeBadge: 'ఆదాయం',
      expenseBadge: 'ఖర్చు',
      transactionIdLabel: 'లావాదేవీ ID',
      timeLabel: 'సమయం',
      typeLabel: 'రకం',
      missingDescriptionFallback: 'వ్యాపార లావాదేవీ',
      loadFailedError: 'వ్యాపార సారాంశం పొందలేకపోయాము.',
      todaySpeechPrefix: 'ఈరోజు వ్యాపార సారాంశం',
    },
    qr: {
      screenTitle: 'QR స్కాన్ చేసి చెల్లించండి',
      description:
        'PhonePe, Google Pay, Paytm లేదా UPI QR కోడ్‌ను కెమెరాతో స్కాన్ చేసి, ఖాతా వివరాలు సరిచూసి పంపండి.',
      frameInstruction: 'QR కోడ్‌ను ఫ్రేమ్ లోపల ఉంచండి.',
      scannerHintSubtext:
        'PhonePe, Google Pay, Paytm మరియు సాధారణ UPI QR కోడ్‌లు పనిచేస్తాయి',
      torchOnBtn: 'ఫ్లాష్ ఆన్ చేయండి',
      torchOffBtn: 'ఫ్లాష్ ఆఫ్ చేయండి',
      decodingLoader: 'QR కోడ్ వివరాలు తనిఖీ చేస్తోంది...',
      cameraUnavailable:
        'ఈ పరికరం లేదా బ్రౌజర్‌లో లైవ్ కెమెరా అందుబాటులో లేదు. చిత్రం ఎంచుకోవచ్చు లేదా క్రింద QR లింక్‌ను పరీక్షించవచ్చు.',
      permissionDeniedActionHint:
        'లైవ్ స్కాన్ కోసం కెమెరా అనుమతి అవసరం. అనుమతి ఇవ్వండి లేదా క్రింద QR లింక్‌ను నమోదు చేయండి.',
      pickImageBtn: 'చిత్రం నుండి QR స్కాన్ చేయండి',
      imageScanWebUnsupported:
        'గ్యాలరీ చిత్రం నుండి QR స్కాన్ Android/iOS మొబైల్ యాప్‌లో పనిచేస్తుంది. లైవ్ కెమెరా లేదా క్రింది ఇన్‌పుట్ వాడండి.',
      imageScanNoQrFound: 'ఎంచుకున్న చిత్రంలో సరైన QR కోడ్ కనిపించలేదు.',
      scanAgainBtn: 'మళ్ళీ స్కాన్ చేయండి',
      manualInputToggle: 'మాన్యువల్ / ఎమ్యులేటర్ QR ఇన్‌పుట్',
      permissionTitle: 'కెమెరా అనుమతి స్థితి',
      permissionGranted: 'కెమెరా అనుమతి ఇవ్వబడింది. లైవ్ QR స్కానర్ సిద్ధంగా ఉంది.',
      permissionDenied: 'కెమెరా అనుమతి నిరాకరించబడింది. అనుమతి ఇవ్వండి లేదా క్రింద QR కోడ్‌ను పరీక్షించండి.',
      permissionUndetermined: 'QR కోడ్ స్కాన్ చేయడానికి కెమెరా అనుమతి అవసరం.',
      requestPermissionBtn: 'కెమెరా అనుమతి ఇవ్వండి',
      scannerPlaceholderNote:
        'మొబైల్ పరికరంలో లైవ్ కెమెరా పనిచేస్తుంది. క్రింద చిత్రం లేదా QR పేలోడ్ ద్వారా కూడా పరీక్షించవచ్చు.',
      testPayloadLabel: 'పరీక్షించే QR డేటా',
      testPayloadPlaceholder: 'upi://pay?pa=shop@swarpay&pn=Kirana%20Store&am=150',
      parseQrButton: 'QR తనిఖీ చేసి వివరాలు చూడండి',
      sampleValidBtn: 'సరైన UPI QR ప్రయత్నించండి',
      sampleInvalidBtn: 'చెల్లని QR ప్రయత్నించండి',
      invalidQrError:
        'చెల్లని QR కోడ్. సరైన UPI చెల్లింపు QR కోడ్ (upi://pay?pa=...) మాత్రమే అనుమతించబడుతుంది.',
      confirmedCardTitle: 'ధృవీకరించిన QR స్వీకర్త',
      merchantLabel: 'స్వీకర్త / షాప్',
      upiLabel: 'UPI ID',
      phoneLabel: 'మొబైల్',
      presetAmountLabel: 'ముందే ఇచ్చిన మొత్తం',
      confirmAndProceed: 'నిర్ధారించి డబ్బు పంపండి',
      contractTitle: 'QR స్కాన్ & చెల్లింపు దశలు',
      step1: '1. కెమెరా & చిత్ర స్కాన్: సురక్షిత అనుమతి మరియు నకిలీ స్కాన్ నిరోధం',
      step2: '2. ఖచ్చితమైన UPI తనిఖీ: చెల్లని URLలు మరియు తప్పు మొత్తాలను తిరస్కరించడం',
      step3: '3. UPI ఖాతా వివరాలు: ఉన్న వివరాలను మాత్రమే చూపించడం',
      step4: '4. పిన్ నిర్ధారణ: డబ్బు పంపే ముందు తప్పనిసరిగా నిర్ధారణ మరియు పిన్',
      goToSendMoney: 'నేరుగా డబ్బు పంపే స్క్రీన్‌కు వెళ్ళండి',
      readInstructionsAloud: 'QR సూచనలు వినండి',
      detailsScreenTitle: 'UPI ఖాతా వివరాలు',
      detailsSubtitle:
        'డబ్బు పంపే ముందు QR కోడ్ నుండి వచ్చిన ఖాతా వివరాలను జాగ్రత్తగా సరిచూడండి.',
      payeeNameLabel: 'స్వీకర్త పేరు',
      qrTypeLabel: 'QR ఖాతా రకం',
      amountLabel: 'మొత్తం',
      currencyLabel: 'కరెన్సీ',
      noteLabel: 'లావాదేవీ గమనిక',
      merchantCategoryLabel: 'వ్యాపార కోడ్',
      providerHintLabel: 'QR యాప్ / హ్యాండిల్',
      statusLabel: 'స్థితి',
      statusValidBadge: 'సరైన UPI QR',
      notAvailableValue: 'అందుబాటులో లేదు',
      notSpecifiedValue: 'పేర్కొనబడలేదు',
      typePersonal: 'పొదుపు ఖాతా',
      typeBusiness: 'కరెంట్ ఖాతా',
      typeUnknown: 'తెలియదు',
      verificationOwnAccount:
        'ధృవీకరించబడింది: మీ స్వర్‌పే ఖాతాకు సరిపోలింది.',
      verificationBackend:
        'ధృవీకరించిన స్వర్‌పే ఖాతా తనిఖీ ద్వారా నిర్ధారించబడింది.',
      verificationMerchantMetadata:
        'QR లోని UPI వ్యాపార కోడ్ (MCC) ఆధారంగా నిర్ధారించబడింది.',
      verificationUnknownNote:
        'QR డేటా నుండి మాత్రమే ఖాతా రకాన్ని ఖచ్చితంగా నిర్ధారించలేము. @హ్యాండిల్ ఆధారంగా స్వర్‌పే అంచనా వేయదు.',
      privacyDisclosureNote:
        'సాధారణ UPI QR లో బ్యాంకు ఖాతా నంబర్, IFSC, బ్యాంకు పేరు లేదా మొబైల్ నంబర్ ఉండవు. లేని వివరాలు ఎప్పుడూ ఊహించబడవు.',
      sendMoneyAction: 'ఈ UPI ID కి డబ్బు పంపండి',
      doneAction: 'పూర్తయింది / హోమ్‌కు వెళ్ళండి',
      readDetailsAloud: 'UPI వివరాలు వినండి',
    },
    help: {
      screenTitle: 'సహాయం & చాట్',
      ruleBasedBadge:
        'సహాయ మార్గదర్శి (ఆఫ్‌లైన్ FAQ)',
      welcomeMessage:
        'నమస్కారం! QR స్కాన్ చేయడం, డబ్బు పంపడం, బ్యాలెన్స్ చూడడం లేదా ఖాతాల గురించి అడగండి.',
      inputPlaceholder: 'మీ ప్రశ్నను ఇక్కడ టైప్ చేయండి...',
      sendQuestionButton: 'అడగండి',
      micInputButton: 'వాయిస్ ఇన్‌పుట్',
      micPendingNotice:
        'వాయిస్ ద్వారా అడగండి, లేదా క్రింది అంశాన్ని నొక్కండి లేక టైప్ చేయండి.',
      quickPromptsTitle: 'త్వరిత సహాయ అంశాలు',
      openTutorialButton: 'దశలవారీ మార్గదర్శి తెరవండి',
      speakLastAnswer: 'సమాధానం వినండి',
      openModulePrefix: 'తెరవండి',
      quickTopics: [
        {
          id: 'qr',
          question: 'QR కోడ్ స్కాన్ చేసి ఎలా చెల్లించాలి?',
          answer:
            'హోమ్ పైనున్న పెద్ద QR స్కాన్ కార్డు నొక్కి, షాప్ QR స్కాన్ చేసి, పేరు సరిచూసి పిన్‌తో చెల్లించండి.',
          route: 'ScanQR',
          actionLabel: 'QR స్కాన్ తెరవండి',
        },
        {
          id: 'send',
          question: 'మొబైల్ నంబర్‌కు డబ్బు ఎలా పంపాలి?',
          answer:
            'డబ్బు పంపండి నొక్కి కాంటాక్ట్ లేదా మొబైల్ ఎంచుకుని మొత్తం ఇవ్వండి. వివరాలు వినిపించిన తర్వాత పిన్‌తో నిర్ధారించండి.',
          route: 'SendMoney',
          actionLabel: 'డబ్బు పంపండి తెరవండి',
        },
        {
          id: 'balance',
          question: 'నా బ్యాలెన్స్ ఎందుకు దాచబడింది?',
          answer:
            'భద్రత కోసం బ్యాలెన్స్ దాచబడి ఉంటుంది. బ్యాలెన్స్ చూడండి తెరిచి పిన్ నిర్ధారించి బటన్ నొక్కితేనే కనిపిస్తుంది.',
          route: 'Balance',
          actionLabel: 'బ్యాలెన్స్ చూడండి తెరవండి',
        },
        {
          id: 'accounts',
          question: 'పొదుపు మరియు కరెంట్ ఖాతాలను ఎలా మార్చాలి?',
          answer:
            'హోమ్‌లో ఖాతాల నిర్వహణ తెరిచి ఖాతాలను ఎంచుకోండి. కరెంట్ ఖాతా ఎంచుకుంటే వ్యాపార సారాంశం కనిపిస్తుంది.',
          route: 'ManageAccounts',
          actionLabel: 'ఖాతాల నిర్వహణ తెరవండి',
        },
        {
          id: 'history',
          question: 'లావాదేవీల చరిత్ర ఎలా చూడాలి?',
          answer:
            'హోమ్‌లో లావాదేవీల చరిత్ర నొక్కి పంపిన మరియు వచ్చిన చెల్లింపులను చూడవచ్చు. ఏదైనా చెల్లింపుపై నొక్కి సారాంశం వినవచ్చు.',
          route: 'TransactionHistory',
          actionLabel: 'లావాదేవీల చరిత్ర తెరవండి',
        },
        {
          id: 'business',
          question: 'వ్యాపార సారాంశం ఎలా చూడాలి?',
          answer:
            'ముందుగా ఖాతాల నిర్వహణలో వ్యాపార ఖాతాను ఎంచుకోండి, తర్వాత హోమ్‌లో వ్యాపార సారాంశం నొక్కండి లేదా వాయిస్ ద్వారా అడగండి.',
          route: 'BusinessSummary',
          actionLabel: 'వ్యాపార సారాంశం తెరవండి',
        },
        {
          id: 'voice',
          question: 'తెలుగు లేదా ఇంగ్లీష్ వాయిస్ కమాండ్లు ఎలా వాడాలి?',
          answer:
            'హోమ్‌లో వాయిస్ సహాయకుడు నొక్కి లేదా ఫీల్డ్‌లోని మైక్ నొక్కి స్పష్టంగా మాట్లాడండి. చెల్లింపు ముందు వివరాలు తప్పక నిర్ధారించండి.',
          route: 'VoiceAssistant',
          actionLabel: 'వాయిస్ సహాయకుడు తెరవండి',
        },
      ],
    },
    voice: {
      screenTitle: 'తెలుగు & ఇంగ్లీష్ వాయిస్ సహాయకుడు',
      subtitle: 'భాషిణి & వాయిస్ గుర్తింపు + తెలుగు కమాండ్ నావిగేషన్',
      targetsTitle: 'సపోర్ట్ చేసే వాయిస్ కమాండ్లు',
      targetsHint:
        'క్రింది తెలుగు లేదా ఇంగ్లీష్ మాటలు చెప్పండి లేదా బటన్ నొక్కండి:',
      helpTitle: 'వాయిస్ సహాయం',
      helpBody:
        'మైక్రోఫోన్ నొక్కి తెలుగు లేదా ఇంగ్లీష్‌లో మాట్లాడండి. మాట స్పష్టంగా లేకపోతే మళ్ళీ చెప్పమని అడుగుతుంది.',
      speakCommandsButton: 'వాయిస్ కమాండ్లు వినండి',
      tapToSpeakCommand: 'మైక్ నొక్కి మాట్లాడండి',
      listeningLabel: 'వింటోంది... ఆపడానికి నొక్కండి',
      processingLabel: 'మాటను ప్రాసెస్ చేస్తోంది...',
      tapToStopLabel: 'వినడం ఆపండి',
      retryVoiceLabel: 'మళ్ళీ ప్రయత్నించండి',
      heardPrefix: 'గుర్తించిన మాట',
      openingPrefix: 'తెరుస్తున్నాను',
      unknownCommandPrompt:
        'క్షమించండి, ఆ కమాండ్ స్పష్టంగా అర్థం కాలేదు. దయచేసి మళ్ళీ చెప్పండి.',
      businessAccountRequiredSpeech:
        'వ్యాపార సారాంశం వ్యాపార ఖాతాలకు మాత్రమే ఉంటుంది. ఖాతాల నిర్వహణ తెరుస్తున్నాను.',
      languageChangedSpeech: 'భాష తెలుగులోకి మార్చబడింది.',
      accountSwitchedSpeech: 'ప్రస్తుత ఖాతా మార్చబడింది.',
      accountNotFoundSpeech:
        'సరిపోయే ఖాతా కనుగొనబడలేదు. ఖాతాల నిర్వహణ తెరుస్తున్నాను.',
      ttsUnavailableNotice:
        'ఈ పరికరంలో తెలుగు వాయిస్ ఇంజిన్ కనుగొనబడలేదు; స్క్రీన్‌పై తెలుగు పాఠ్యం చూపించబడుతుంది.',
      voiceConfirmTitle: 'వాయిస్ ఇన్‌పుట్ నిర్ధారించండి',
      voiceConfirmUseBtn: 'నిర్ధారించి నింపండి',
      voiceConfirmRetryBtn: 'మళ్ళీ చెప్పండి',
      invalidVoiceFieldValue:
        'ఈ ఫీల్డ్‌కు సరైన విలువ అర్థం కాలేదు. మళ్ళీ చెప్పండి లేదా కీబోర్డ్ వాడండి.',
      testCommandLabel: 'లేదా వాయిస్ కమాండ్ వాక్యాన్ని టైప్ చేసి పరీక్షించండి',
      testCommandPlaceholder: 'ఉదా: నా బ్యాలెన్స్ ఎంత? లేదా ఈరోజు వ్యాపార సారాంశం',
      runCommandButton: 'కమాండ్ నడపండి',
      changeLanguageLabel: 'భాష మార్చండి',
      selectAccountLabel: 'ఖాతా ఎంచుకోండి',
      sendMoneyMissingRecipient:
        'స్వీకర్త పేరు గుర్తించబడింది. కొనసాగే ముందు స్వీకర్త మొబైల్ నంబర్ లేదా UPI ID ఇవ్వండి.',
      sendMoneyMissingAmount:
        'దయచేసి పంపవలసిన మొత్తం నమోదు చేయండి లేదా మైక్ ద్వారా చెప్పండి.',
      sendMoneyVoiceConfirmAsk:
        'వివరాలు సరిచూసి పరిశీలించండి నొక్కి, మీ పిన్‌తో నిర్ధారించండి.',
    },
    profile: {
      screenTitle: 'నా ప్రొఫైల్',
      demoProfileLabel: 'ప్రివ్యూ ప్రొఫైల్',
      authProfileLabel: 'ధృవీకరించిన ప్రొఫైల్',
      demoNotice:
        'ప్రొఫైల్ వివరాలు చూడటానికి మీ ఖాతాతో లాగిన్ అవ్వండి.',
      mobileLabel: 'మొబైల్ నంబర్',
      activeAccountLabel: 'ప్రస్తుత ఖాతా',
      availableTypesLabel: 'అందుబాటులో ఉన్న ఖాతా రకాలు',
      allAccountsLabel: 'జతచేసిన ఖాతాలు',
      manageAccountsButton: 'బ్యాంకు ఖాతాల నిర్వహణ',
      replayTutorialButton: 'మార్గదర్శి మళ్ళీ చూడండి',
      refreshButton: 'మళ్ళీ లోడ్ చేయండి',
      readProfileAloud: 'ప్రొఫైల్ వివరాలు వినండి',
      loadFailedError: 'ప్రొఫైల్ వివరాలు లోడ్ కాలేదు.',
    },
    settings: {
      screenTitle: 'సెట్టింగ్స్',
      languageLabel: 'యాప్ భాష (తెలుగు / English)',
      openProfileButton: 'ప్రొఫైల్ తెరవండి',
      openHelpButton: 'సహాయం & వాయిస్ తెరవండి',
      openTutorialButton: 'మార్గదర్శి తెరవండి',
      readSettingsAloud: 'సెట్టింగ్స్ వినండి',
      aboutTitle: 'స్వర్‌పే గురించి',
      aboutProjectLabel: 'ప్రాజెక్ట్ శీర్షిక',
      aboutProjectValue:
        'Voice-First UPI Assistant for Illiterate and Low-Literacy Users',
      aboutDisclosure:
        'ఖాతాలు మరియు బ్యాలెన్స్ వివరాలు స్వర్‌పే అభ్యాస వాతావరణంలో నిర్వహించబడతాయి.',
    },
    biometrics: {
      sectionTitle: 'బయోమెట్రిక్ నిర్ధారణ',
      enableButton: 'వేలిముద్ర / ఫేస్ లాగిన్ ఆన్ చేయండి',
      disableButton: 'బయోమెట్రిక్ లాగిన్ ఆఫ్ చేయండి',
      enabledStatus: 'బయోమెట్రిక్ లాగిన్ మరియు చెల్లింపు అనుమతి ఆన్‌లో ఉంది',
      disabledStatus: 'బయోమెట్రిక్ నిర్ధారణ ఆఫ్‌లో ఉంది',
      unavailableNotice:
        'ఈ పరికరంలో వేలిముద్ర లేదా ఫేస్ అన్లాక్ అందుబాటులో లేదు. మొబైల్ & పిన్ పనిచేస్తుంది.',
      loginButton: 'వేలిముద్ర / ఫేస్‌తో లాగిన్ అవ్వండి',
      loginPrompt: 'స్వర్‌పేలోకి లాగిన్ అవ్వడానికి మీ వేలిముద్ర లేదా ముఖాన్ని చూపించండి',
      enrollPrompt: 'బయోమెట్రిక్ జతచేయడానికి వేలిముద్ర లేదా ముఖాన్ని నిర్ధారించండి',
      balancePrompt: 'మీ బ్యాలెన్స్ చూడటానికి వేలిముద్ర లేదా ముఖాన్ని నిర్ధారించండి',
      payPrompt: 'చెల్లింపును నిర్ధారించడానికి వేలిముద్ర లేదా ముఖాన్ని చూపించండి',
      enterPinToEnable: 'బయోమెట్రిక్ ఆన్ చేయడానికి మీ 4 లేదా 6 అంకెల పిన్ నమోదు చేయండి',
      authMethodLabel: 'నిర్ధారణ విధానాన్ని ఎంచుకోండి',
      payWithBiometricsBtn: 'బయోమెట్రిక్స్‌తో చెల్లించండి',
      payWithPinBtn: 'UPI పిన్‌తో చెల్లించండి',
      checkWithBiometricsBtn: 'బయోమెట్రిక్స్‌తో చూడండి',
      checkWithPinBtn: 'UPI పిన్‌తో చూడండి',
      cancelledOrFailed:
        'బయోమెట్రిక్ నిర్ధారణ రద్దు అయింది లేదా విఫలమైంది. దయచేసి UPI పిన్ వాడండి.',
      notEnrolledHint:
        'బయోమెట్రిక్ లాగిన్ ఇంకా సెటప్ కాలేదు. ముందుగా పిన్‌తో లాగిన్ అయి సెట్టింగ్స్‌లో ఆన్ చేయండి.',
      enrollSuccess: 'ఈ పరికరంలో బయోమెట్రిక్ నిర్ధారణ ఆన్ చేయబడింది.',
      disableSuccess: 'బయోమెట్రిక్ నిర్ధారణ ఆఫ్ చేయబడింది.',
      fallbackToPinHint: 'బయోమెట్రిక్స్ పనిచేయకపోతే క్రింద UPI పిన్ ఉపయోగించండి.',
    },
    errors: {
      invalidCredentials:
        'మొబైల్ నంబర్ లేదా పిన్ తప్పుగా ఉంది. దయచేసి మళ్ళీ ప్రయత్నించండి.',
      invalidPin: 'తప్పు UPI పిన్. దయచేసి మళ్ళీ ప్రయత్నించండి.',
      mobileAlreadyRegistered:
        'ఈ మొబైల్ నంబర్ ఇప్పటికే నమోదై ఉంది. దయచేసి లాగిన్ అవ్వండి.',
      upiAlreadyLinked: 'ఈ UPI ID ఇప్పటికే మరొక ఖాతాతో జతచేయబడింది.',
      insufficientBalance: 'మీ ఖాతాలో తగినంత బ్యాలెన్స్ లేదు.',
      sameAccountTransfer: 'అదే ఖాతాకు డబ్బు బదిలీ చేయలేరు.',
      recipientNotFound:
        'స్వీకర్త వివరాలను నిర్ధారించలేకపోయాము. దయచేసి మళ్ళీ ప్రయత్నించండి.',
      biometricFailed:
        'బయోమెట్రిక్ నిర్ధారణ విఫలమైంది. దయచేసి పిన్ ఉపయోగించండి.',
      biometricNotEnabled:
        'ఈ ఖాతాకు బయోమెట్రిక్ నిర్ధారణ ఆన్ చేయబడలేదు.',
      networkError: 'దయచేసి మీ ఇంటర్నెట్ కనెక్షన్ తనిఖీ చేయండి.',
      requestTimeout:
        'అభ్యర్థన సమయం ముగిసింది. దయచేసి మళ్ళీ ప్రయత్నించండి.',
      sessionExpired:
        'మీ సెషన్ గడువు ముగిసింది. దయచేసి మళ్ళీ లాగిన్ అవ్వండి.',
      businessAccountRequired:
        'వ్యాపార సారాంశం కరెంట్ ఖాతాకు మాత్రమే అందుబాటులో ఉంటుంది.',
      accountNotFound:
        'ఎంచుకున్న ఖాతా కనుగొనబడలేదు. దయచేసి ఖాతాల నిర్వహణలో సరిచూడండి.',
      duplicateTransferRef:
        'ఈ చెల్లింపు రిఫరెన్స్ ఇప్పటికే వేరే బదిలీలో ఉపయోగించబడింది.',
      serverError:
        'సేవ తాత్కాలికంగా అందుబాటులో లేదు. దయచేసి కొద్దిసేపటి తర్వాత ప్రయత్నించండి.',
      genericRequestFailed:
        'అభ్యర్థనను పూర్తి చేయలేకపోయాము. దయచేసి మళ్ళీ ప్రయత్నించండి.',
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
      qrDetails: 'QR వివరాలు',
      businessSummary: 'వ్యాపార సారాంశం',
      manageAccounts: 'ఖాతాల నిర్వహణ',
      help: 'సహాయం',
      profile: 'ప్రొఫైల్',
      settings: 'సెట్టింగ్స్',
      voiceAssistant: 'వాయిస్ సహాయకుడు',
    },
  },
};
