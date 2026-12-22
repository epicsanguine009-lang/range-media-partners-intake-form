// ============================================================================
// Client & Talent Request Intake Form — Complete Conditional Schema
// ============================================================================

export const BOOKING_AS_OPTIONS = [
  'Individual',
  'Brand / Company / Agency',
  'Media Outlet / Podcast',
  'Event Organizer',
  'Charity / Nonprofit',
];

export const REQUEST_TYPES = [
  'Private Meeting / Union',
  'Brand Partnership / Pitch',
  'Media Interview / Podcast',
  'Speaking Engagement / Panel',
  'Corporate or Private Event',
  'Charity / Fundraising Appearance',
  'Creative Collaboration',
];

export const FORMAT_OPTIONS = ['In-person', 'Virtual', 'Hybrid'];

export const YES_NO_OPTIONS = ['Yes', 'No'];

export const UNION_NATURE_OPTIONS = [
  '',
  'Fan reunion',
  'Personal introduction',
  'Romantic or marriage inquiry',
  'Private personal matter',
];

export const UNION_SETTING_OPTIONS = [
  '',
  'Public venue',
  'Managed meet-and-greet',
  'Virtual introduction',
  "Open to management's preference",
];

export const FLEXIBILITY_OPTIONS = [
  'Fixed',
  'Within 1 week',
  'Within 1 month',
  'Open',
];

export const DURATION_OPTIONS = [
  '',
  'Under 15 min',
  '15–30 min',
  '30–60 min',
  '1–2 hrs',
  'Half day',
  'Full day',
];

export const VENUE_ACCESS_OPTIONS = [
  '',
  'Private',
  'Invite-only',
  'Ticketed',
  'Public',
];

export const VIDEO_PLATFORMS = [
  '',
  'Zoom',
  'Microsoft Teams',
  'Google Meet',
  'StreamYard',
  'Other',
];

export const PARTICIPATION_OPTIONS = [
  'Conversation',
  'Photos',
  'Autographs',
  'Video shout-out',
  'Speech',
  'Q&A',
  'Product interaction',
  'Pre-event briefing',
];

export const RECORDING_OPTIONS = [
  'No recording',
  'Personal photos only',
  'Internal use',
  'Public broadcast',
];

export const COMPENSATION_OPTIONS = [
  'Paid appearance',
  'Travel & expenses only',
  'Charity donation',
  'Unpaid',
];

export const CURRENCY_OPTIONS = ['USD', 'GBP', 'EUR', 'NGN', 'CAD', 'AUD'];

export const NEGOTIABILITY_OPTIONS = ['Fixed budget', 'Somewhat flexible', 'Open to discussion'];

export const EXPENSE_OPTIONS = [
  'Flights',
  'Local transport',
  'Hotel',
  'Meals',
  'Personal security',
  'Styling',
  'None',
];

export const TIMEZONE_OPTIONS = [
  '',
  'UTC (GMT+0)',
  'WAT — Lagos (GMT+1)',
  'GMT / BST — London',
  'CET / CEST — Central Europe',
  'EST / EDT — US Eastern',
  'CST / CDT — US Central',
  'PST / PDT — US Pacific',
  'GST — Dubai (GMT+4)',
  'Other (specify in notes)',
];

export const UNION_TYPE_VALUE = 'Private Meeting / Union';
export const CHARITY_TYPE_VALUE = 'Charity / Fundraising Appearance';
export const MEDIA_TYPE_VALUE = 'Media Interview / Podcast';
export const BRAND_TYPE_VALUE = 'Brand Partnership / Pitch';
export const CORP_EVENT_VALUE = 'Corporate or Private Event';

export function generateReferenceId() {
  const year = new Date().getFullYear();
  const token = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `REQ-${year}-${token}`;
}

export function getTodayISO() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

export const DEFAULT_CLIENT_NAME = 'BARBARA KAIL';

export function createEmptyForm() {
  return {
    referenceId: generateReferenceId(),

    // Pre-filled requester (Who You Are section skipped)
    fullName: DEFAULT_CLIENT_NAME,
    email: '',
    phone: '',
    bookingAs: 'Individual',

    // Step 2: Your Request
    requestType: UNION_TYPE_VALUE,
    requestDescription: '',
    whyThisTalent: '',
    format: 'In-person',

    // Branch A: Organization Details (Q3 != Individual)
    orgName: '',
    orgWebsite: '',
    orgRoleAuthority: '',
    workedBefore: 'No',
    workedBeforeDetails: '',
    associatedSponsors: '',

    // Branch B1: Private Meeting / Union
    unionNature: '',
    unionAgeConfirmed: false,
    unionMetBefore: 'No',
    unionMetBeforeDetails: '',
    unionMessage: '',
    unionSocialLink: '',
    unionPreferredSetting: '',
    unionAckNoGuarantee: false,
    unionAckNoScam: false,
    unionAckBoundaries: false,

    // Branch B2: Charity / Fundraising Appearance
    charityNumber: '',
    charityProofFileName: '',
    charitySummary: '',

    // Branch B3: Media Interview / Podcast
    mediaShowNameLink: '',
    mediaAudienceReach: '',
    mediaTopics: '',

    // Branch B4: Brand Partnership / Pitch
    brandCategory: '',
    brandTargetMarket: '',
    brandTimeline: '',
    brandExclusivity: '',

    // Branch C: Timing, Venue & Virtual Logistics
    unionWantsSpecificDateOrVenue: false,
    preferredDate: '',
    preferredTime: '',
    timeZone: '',
    dateFlexibility: 'Fixed',
    alternativeDates: '',
    expectedDuration: '',
    venueNameAddress: '',
    venueCityCountry: '',
    venueAccess: '',
    estimatedAttendees: '',
    keyPeopleInRoom: '',
    minorsPresent: 'No',
    minorsGuardianConfirmed: false,
    otherPublicFigures: '',
    securityMeasures: '',
    dressCodeRules: '',
    videoPlatform: '',
    techCheckNeeded: 'Yes',

    // Branch D: Deliverables, Media & Usage Rights (Q4 != Union)
    expectedParticipation: [],
    recordingPlan: 'No recording',
    usagePlatforms: '',
    usageDuration: '',
    talentEditApproval: 'Yes',
    pressPresent: 'No',
    pressDetails: '',
    socialPostsRequested: 'No',
    socialDeliverables: '',
    socialUsageDuration: '',
    socialExclusivity: '',
    giftingIncluded: 'No',
    giftingDetails: '',
    giftingValue: '',
    giftingObligations: '',

    // Branch E: Budget, Travel & NDA (Q4 != Union)
    compensationType: 'Paid appearance',
    budgetAmount: '',
    budgetCurrency: 'USD',
    budgetNegotiability: 'Somewhat flexible',
    paymentSchedule: '',
    invoicingContact: '',
    charityDonationAmount: '',
    charityDonationCurrency: 'USD',
    coveredExpenses: [],
    ndaRequired: 'No',

    // Final Step — Always Shown
    responseByDate: '',
    supportingFileName: '',
    supportingLink: '',
    referralSource: '',
    hasCharityDonations: '',
    charityDonationsDetails: '',

    declAccurate: false,
    declNoGuarantee: false,
    declPrivacyBoundaries: false,
    declConsentStorage: false,

    signatureMode: 'draw',
    signatureTyped: '',
    signatureDataUrl: '',
    signedDate: getTodayISO(),
  };
}

// ============================================================================
// Branch Visibility Helpers
// ============================================================================

export function getBranches(data, previewAll = false) {
  const isUnion = data.requestType === UNION_TYPE_VALUE;
  const isOrg = data.bookingAs !== 'Individual';
  const showBranchA = previewAll || isOrg;
  const isCharity = previewAll || data.requestType === CHARITY_TYPE_VALUE;
  const isMedia = previewAll || data.requestType === MEDIA_TYPE_VALUE;
  const isBrand = previewAll || data.requestType === BRAND_TYPE_VALUE;
  const showUnionSection = previewAll || isUnion;
  const showBranchB = previewAll || showUnionSection || isCharity || isMedia || isBrand;

  const showNonUnionTiming = previewAll || !isUnion;
  const showUnionTiming = isUnion && Boolean(data.unionWantsSpecificDateOrVenue);
  const showInPersonLogistics =
    previewAll || (!isUnion && (data.format === 'In-person' || data.format === 'Hybrid'));
  const showVirtualLogistics =
    previewAll || data.format === 'Virtual' || data.format === 'Hybrid';
  const showBranchC =
    previewAll || showNonUnionTiming || showUnionTiming || showInPersonLogistics || showVirtualLogistics;

  const showBranchD = previewAll || !isUnion;
  const showBranchE = previewAll || !isUnion;
  const showCoveredExpenses =
    previewAll || (showBranchE && data.compensationType !== 'Unpaid' && data.format !== 'Virtual');
  const showNda =
    previewAll ||
    (showBranchE &&
      (data.compensationType === 'Paid appearance' ||
        data.requestType === BRAND_TYPE_VALUE ||
        data.requestType === CORP_EVENT_VALUE));

  return {
    isUnion: showUnionSection,
    actualIsUnion: isUnion,
    isOrg,
    showBranchA,
    showBranchB,
    isCharity,
    isMedia,
    isBrand,
    showBranchC,
    showNonUnionTiming,
    showUnionTiming,
    showInPersonLogistics,
    showVirtualLogistics,
    showBranchD,
    showUsageDetails:
      previewAll ||
      data.recordingPlan === 'Internal use' ||
      data.recordingPlan === 'Public broadcast',
    showBranchE,
    showCoveredExpenses,
    showNda,
  };
}

export const ALL_NAV_SECTIONS = [
  { id: 'step-2', num: '01', label: 'Your Request' },
  { id: 'branch-a', num: 'A', label: 'Organization' },
  { id: 'branch-b', num: 'B', label: 'Request Details' },
  { id: 'branch-c', num: 'C', label: 'Timing & Venue' },
  { id: 'branch-d', num: 'D', label: 'Deliverables & Media' },
  { id: 'branch-e', num: 'E', label: 'Budget & NDA' },
  { id: 'step-final', num: '✓', label: 'Final Declarations' },
];

export function getNavSections(data, previewAll = false) {
  const b = getBranches(data, false);
  return ALL_NAV_SECTIONS.map((sec) => {
    let active = true;
    let label = sec.label;
    if (sec.id === 'branch-a') active = b.showBranchA;
    if (sec.id === 'branch-b') {
      active = b.showBranchB;
      if (!previewAll) {
        label = b.actualIsUnion
          ? 'Private Meeting / Union'
          : b.isCharity
          ? 'Charity Details'
          : b.isMedia
          ? 'Media Details'
          : 'Brand Pitch';
      }
    }
    if (sec.id === 'branch-c') active = b.showBranchC;
    if (sec.id === 'branch-d') active = b.showBranchD;
    if (sec.id === 'branch-e') active = b.showBranchE;
    return { ...sec, label, active };
  });
}

// ============================================================================
// Dynamic Required Fields & Validation
// ============================================================================

export function getRequiredFieldKeys(data) {
  const b = getBranches(data);
  const keys = [
    'requestDescription',
  ];

  if (b.showBranchA) {
    keys.push('orgName');
  }

  if (b.isUnion) {
    keys.push(
      'unionAgeConfirmed',
      'unionMessage',
      'unionAckNoGuarantee',
      'unionAckNoScam',
      'unionAckBoundaries'
    );
  }
  if (b.isCharity) {
    keys.push('charityNumber');
  }
  if (b.isMedia) {
    keys.push('mediaShowNameLink');
  }

  if (b.showNonUnionTiming) {
    keys.push('preferredDate', 'preferredTime', 'timeZone');
  }
  if (b.showInPersonLogistics) {
    keys.push('venueNameAddress', 'venueCityCountry');
  }

  keys.push(
    'declAccurate',
    'declNoGuarantee',
    'declPrivacyBoundaries',
    'declConsentStorage',
    'signatureDataUrl'
  );
  return keys;
}

export function countCompletedRequired(data) {
  const keys = getRequiredFieldKeys(data);
  let done = 0;
  for (const key of keys) {
    const val = data[key];
    if (typeof val === 'boolean') {
      if (val) done += 1;
    } else if (typeof val === 'string' && val.trim().length > 0) {
      done += 1;
    }
  }
  return { done, total: keys.length };
}

export function validateIntakeForm(data) {
  const b = getBranches(data);
  const errors = {};

  if (!data.requestDescription.trim()) {
    errors.requestDescription = 'Please provide a brief description of your request.';
  }

  if (b.showBranchA && !data.orgName.trim()) {
    errors.orgName = 'Please enter your organization or company name.';
  }

  if (b.isUnion) {
    if (!data.unionAgeConfirmed) {
      errors.unionAgeConfirmed = 'You must confirm you are 18 years of age or older.';
    }
    if (!data.unionMessage.trim()) {
      errors.unionMessage = 'Please share your personal message or reason for this request.';
    }
    if (!data.unionAckNoGuarantee) {
      errors.unionAckNoGuarantee = 'Please acknowledge that management cannot guarantee a response or relationship.';
    }
    if (!data.unionAckNoScam) {
      errors.unionAckNoScam = 'Please confirm you have not been asked for money or gifts by an unverified third party.';
    }
    if (!data.unionAckBoundaries) {
      errors.unionAckBoundaries = "Please agree to respect the talent's decision, privacy, and boundaries.";
    }
  }

  if (b.isCharity && !data.charityNumber.trim()) {
    errors.charityNumber = 'Please enter your registered charity or 501(c)(3) number.';
  }
  if (b.isMedia && !data.mediaShowNameLink.trim()) {
    errors.mediaShowNameLink = 'Please enter the show or publication name and link.';
  }

  if (b.showNonUnionTiming) {
    if (!data.preferredDate) errors.preferredDate = 'Please choose a preferred date.';
    if (!data.preferredTime) errors.preferredTime = 'Please choose a preferred time.';
    if (!data.timeZone) errors.timeZone = 'Please select a time zone.';
  }

  if (b.showInPersonLogistics) {
    if (!data.venueNameAddress.trim()) {
      errors.venueNameAddress = 'Please enter the venue name and full address.';
    }
    if (!data.venueCityCountry.trim()) {
      errors.venueCityCountry = 'Please enter the city and country.';
    }
  }

  if (!data.declAccurate) {
    errors.declAccurate = 'Please confirm the information is accurate and you are authorized.';
  }
  if (!data.declNoGuarantee) {
    errors.declNoGuarantee = 'Please acknowledge that submission does not guarantee acceptance.';
  }
  if (!data.declPrivacyBoundaries) {
    errors.declPrivacyBoundaries = "Please agree to respect the talent's privacy and boundaries.";
  }
  if (!data.declConsentStorage) {
    errors.declConsentStorage = 'Please consent to your information being reviewed and stored.';
  }
  if (!data.signatureDataUrl) {
    errors.signatureDataUrl = 'Please draw or type your signature to complete submission.';
  }

  return errors;
}
