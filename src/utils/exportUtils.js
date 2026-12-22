const CSV_COLUMNS = [
  { key: 'referenceId', label: 'Reference ID' },
  { key: 'submittedAt', label: 'Exported / Submitted At' },
  // Step 1
  { key: 'fullName', label: 'Full Name' },
  { key: 'email', label: 'Email Address' },
  { key: 'phone', label: 'Phone Number' },
  { key: 'bookingAs', label: 'Booking As' },
  // Step 2
  { key: 'requestType', label: 'Type of Request' },
  { key: 'requestDescription', label: 'Description of Request' },
  { key: 'whyThisTalent', label: 'Why Specifically This Talent' },
  { key: 'format', label: 'Format' },
  // Branch A
  { key: 'orgName', label: 'Organization Name' },
  { key: 'orgWebsite', label: 'Website / Social Handles' },
  { key: 'orgRoleAuthority', label: 'Role & Decision-Making Authority' },
  { key: 'workedBefore', label: 'Worked Together Before' },
  { key: 'workedBeforeDetails', label: 'Previous Work Details' },
  { key: 'associatedSponsors', label: 'Associated Sponsors / Partners' },
  // Branch B — Fan Union
  { key: 'unionNature', label: 'Union Request Nature' },
  { key: 'unionAgeConfirmed', label: 'Age 18+ Confirmed' },
  { key: 'unionMetBefore', label: 'Met / Communicated Before' },
  { key: 'unionMetBeforeDetails', label: 'Prior Contact Details' },
  { key: 'unionMessage', label: 'Personal Message / Union Reason' },
  { key: 'unionSocialLink', label: 'Identity / Social Profile Link' },
  { key: 'unionPreferredSetting', label: 'Union Preferred Setting' },
  { key: 'unionAckNoGuarantee', label: 'Ack: No Guarantee' },
  { key: 'unionAckNoScam', label: 'Ack: No Third-Party Scam Request' },
  { key: 'unionAckBoundaries', label: 'Ack: Respect Boundaries' },
  // Branch B — Charity / Media / Brand
  { key: 'charityNumber', label: 'Charity / 501(c)(3) Number' },
  { key: 'charityProofFileName', label: 'Nonprofit Proof File' },
  { key: 'charitySummary', label: 'Cause & Fundraising Goal' },
  { key: 'mediaShowNameLink', label: 'Show / Publication & Link' },
  { key: 'mediaAudienceReach', label: 'Audience Reach' },
  { key: 'mediaTopics', label: 'Proposed Topics / Questions' },
  { key: 'brandCategory', label: 'Product / Service Category' },
  { key: 'brandTargetMarket', label: 'Target Market' },
  { key: 'brandTimeline', label: 'Campaign Timeline' },
  { key: 'brandExclusivity', label: 'Exclusivity Needs' },
  // Branch C
  { key: 'unionWantsSpecificDateOrVenue', label: 'Union: Specific Date/Setting Requested' },
  { key: 'preferredDate', label: 'Preferred Date' },
  { key: 'preferredTime', label: 'Preferred Time' },
  { key: 'timeZone', label: 'Time Zone' },
  { key: 'dateFlexibility', label: 'Date Flexibility' },
  { key: 'alternativeDates', label: 'Alternative Dates' },
  { key: 'expectedDuration', label: 'Expected Duration' },
  { key: 'venueNameAddress', label: 'Venue Name & Full Address' },
  { key: 'venueCityCountry', label: 'Venue City / Country' },
  { key: 'venueAccess', label: 'Venue Access' },
  { key: 'estimatedAttendees', label: 'Estimated Attendees' },
  { key: 'keyPeopleInRoom', label: 'Key People in Room' },
  { key: 'minorsPresent', label: 'Minors Present' },
  { key: 'minorsGuardianConfirmed', label: 'Guardian / Chaperone Confirmed' },
  { key: 'otherPublicFigures', label: 'Other Public Figures' },
  { key: 'securityMeasures', label: 'Security Measures' },
  { key: 'dressCodeRules', label: 'Dress Code / Rules' },
  { key: 'videoPlatform', label: 'Video Platform' },
  { key: 'techCheckNeeded', label: 'Tech Check Needed' },
  // Branch D
  { key: 'expectedParticipation', label: 'Expected Participation' },
  { key: 'recordingPlan', label: 'Recording / Broadcast Plan' },
  { key: 'usagePlatforms', label: 'Usage Platforms' },
  { key: 'usageDuration', label: 'Usage / Licensing Duration' },
  { key: 'talentEditApproval', label: 'Talent Edit Approval' },
  { key: 'pressPresent', label: 'Press Present' },
  { key: 'pressDetails', label: 'Press Outlets & Expectations' },
  { key: 'socialPostsRequested', label: 'Social Posts / Endorsements Requested' },
  { key: 'socialDeliverables', label: 'Social Deliverables' },
  { key: 'socialUsageDuration', label: 'Social Usage Duration' },
  { key: 'socialExclusivity', label: 'Category Exclusivity' },
  { key: 'giftingIncluded', label: 'Gifting / Product Placement' },
  { key: 'giftingDetails', label: 'Gifting Item Description' },
  { key: 'giftingValue', label: 'Gifting Value' },
  { key: 'giftingObligations', label: 'Posting Obligations' },
  // Branch E
  { key: 'compensationType', label: 'Compensation Type' },
  { key: 'budgetAmount', label: 'Budget / Fee Offer' },
  { key: 'budgetCurrency', label: 'Fee Currency' },
  { key: 'budgetNegotiability', label: 'Budget Negotiability' },
  { key: 'paymentSchedule', label: 'Payment Schedule' },
  { key: 'invoicingContact', label: 'Invoicing Contact' },
  { key: 'charityDonationAmount', label: 'Charity Donation Amount' },
  { key: 'charityDonationCurrency', label: 'Donation Currency' },
  { key: 'coveredExpenses', label: 'Covered Expenses' },
  { key: 'ndaRequired', label: 'NDA Required' },
  // Final Step
  { key: 'responseByDate', label: 'Response Needed By' },
  { key: 'supportingFileName', label: 'Supporting Material File' },
  { key: 'supportingLink', label: 'Supporting Material Link' },
  { key: 'referralSource', label: 'How Did You Hear / Referred By' },
  { key: 'hasCharityDonations', label: 'Participated in Charity Donations' },
  { key: 'charityDonationsDetails', label: 'Charity Donation Details' },
  { key: 'declAccurate', label: 'Decl: Accurate & Authorized' },
  { key: 'declNoGuarantee', label: 'Decl: No Guarantee' },
  { key: 'declPrivacyBoundaries', label: 'Decl: Privacy & Boundaries' },
  { key: 'declConsentStorage', label: 'Decl: Consent to Store' },
  { key: 'signatureMode', label: 'Signature Mode' },
  { key: 'signatureTyped', label: 'Typed Signature Text' },
  { key: 'signaturePresent', label: 'Signature Captured' },
  { key: 'signedDate', label: 'Date Signed' },
];

function escapeCsvCell(value) {
  let str = '';
  if (Array.isArray(value)) {
    str = value.join('; ');
  } else if (typeof value === 'boolean') {
    str = value ? 'Yes' : 'No';
  } else if (value !== null && value !== undefined) {
    str = String(value);
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerDownload(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function sanitizeFilename(input) {
  return (input || 'intake-request')
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export function exportEntriesToJSON(entries, baseName) {
  const normalized = entries.map((entry) => ({
    ...entry,
    signatureCaptured: Boolean(entry.signatureDataUrl),
  }));
  const payload =
    normalized.length === 1
      ? normalized[0]
      : {
          exportedAt: new Date().toISOString(),
          count: normalized.length,
          entries: normalized,
        };
  const filename = `${sanitizeFilename(baseName)}.json`;
  triggerDownload(
    JSON.stringify(payload, null, 2),
    filename,
    'application/json;charset=utf-8'
  );
  return filename;
}

export function exportEntriesToCSV(entries, baseName) {
  const headerLine = CSV_COLUMNS.map((col) => escapeCsvCell(col.label)).join(',');
  const dataLines = entries.map((entry) =>
    CSV_COLUMNS.map((col) => {
      if (col.key === 'submittedAt') {
        return escapeCsvCell(entry.submittedAt || new Date().toISOString());
      }
      if (col.key === 'signaturePresent') {
        return escapeCsvCell(Boolean(entry.signatureDataUrl));
      }
      return escapeCsvCell(entry[col.key]);
    }).join(',')
  );
  const csvContent = '\uFEFF' + [headerLine, ...dataLines].join('\r\n');
  const filename = `${sanitizeFilename(baseName)}.csv`;
  triggerDownload(csvContent, filename, 'text/csv;charset=utf-8');
  return filename;
}
