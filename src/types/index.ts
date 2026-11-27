export type AppRole =
  | 'SUPER_ADMIN'
  | 'MAIN_ADMIN'
  | 'BLOOD_DONATION_ADMIN'
  | 'PUBLIC_GRIEVANCE_ADMIN'
  | 'SOCIAL_ASSISTANCE_ADMIN'
  | 'DONATION_CAMPAIGN_ADMIN'
  | 'NEWS_EVENTS_ADMIN'
  | 'BUSINESS_DIRECTORY_ADMIN'
  | 'EMPLOYMENT_ADMIN'
  | 'CONTENT_MODERATOR'
  | 'CITIZEN';

export type BloodGroup = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';

export type UserGender = 'MALE' | 'FEMALE' | 'OTHER';

export type GrievanceStatus =
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'INFO_REQUIRED'
  | 'FORWARDED_TO_AUTHORITY'
  | 'IN_PROGRESS'
  | 'RESOLVED'
  | 'CLOSED'
  | 'REJECTED';

export type GrievanceCategory = string;

export const DEFAULT_GRIEVANCE_CATEGORIES: string[] = [
  'सड़क एवं गड्ढे',
  'पेयजल आपूर्ति',
  'नाली व सीवरेज',
  'कचरा व साफ-सफाई',
  'स्ट्रीट लाइट',
  'बिजली आपूर्ति',
  'यातायात व अतिक्रमण',
  'सार्वजनिक सुरक्षा',
];

export interface SectionPermission {
  sectionId: string;
  enabled: boolean;
  canAdd: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canVerifyOrStatus: boolean;
  canExportData: boolean;
}

export interface UserPromotion {
  isPromoted: boolean;
  promotedTitle?: string;
  canAccessAdminPanel?: boolean;
  sectionPermissions: SectionPermission[];
  promotedBy?: string;
  updatedAt?: string;
}

export type AppLanguageCode =
  | 'hi'
  | 'en'
  | 'gu'
  | 'mr'
  | 'pa'
  | 'bn'
  | 'ur'
  | 'ta'
  | 'te'
  | 'kn'
  | 'ml';

export type UserPostPrivacyMode = 'PUBLIC' | 'PRIVATE' | 'ALWAYS_PRIVATE';

export interface User {
  id: string;
  mobile: string;
  username: string; // Unique citizen identifier, e.g. @pawan_bng
  fullName: string;
  wardLocality: string;
  email?: string;
  gender?: UserGender;
  hideMobile?: boolean;
  bloodGroup?: BloodGroup;
  avatarUrl?: string;
  password?: string;
  preferredLanguage?: AppLanguageCode;
  role: AppRole;
  promotion?: UserPromotion;
  isMobileVerified: boolean;
  isVerified?: boolean;
  isBanned?: boolean;
  bannedAt?: string;
  bannedReason?: string;
  bannedBy?: string;
  postPrivacyMode?: UserPostPrivacyMode;
  postPrivacyUpdatedAt?: string;
  postPrivacyUpdatedBy?: string;
  createdAt: string;
}

export interface ComplaintUpdate {
  id: string;
  complaintId: string;
  status: GrievanceStatus;
  note: string;
  authorName: string;
  isInternalOnly: boolean;
  mediaUrls?: string[];
  createdAt: string;
}

export interface CivicComplaint {
  id: string;
  ticketNumber: string;
  userId: string;
  userName: string;
  userMobile: string;
  category: GrievanceCategory;
  title: string;
  description: string;
  wardLocality: string;
  locationLat?: number;
  locationLng?: number;
  mediaUrls: string[];
  status: GrievanceStatus;
  isOfficialForwarded: boolean;
  officialDepartmentRef?: string;
  assignedAdminName?: string;
  updates: ComplaintUpdate[];
  likes?: number;
  likedBy?: string[];
  comments?: SocialPostComment[];
  createdAt: string;
  updatedAt: string;
}

export interface BloodDonor {
  id: string;
  userId: string;
  fullName: string;
  bloodGroup: BloodGroup;
  wardLocality: string;
  mobile: string;
  lastDonatedDate?: string;
  isAvailable: boolean;
  consentPublicContact: boolean;
  donationCount: number;
  createdAt: string;
}

export interface BloodRequest {
  id: string;
  requesterName: string;
  contactNumber: string;
  patientName: string;
  bloodGroup: BloodGroup;
  unitsRequired: number;
  hospitalName: string;
  hospitalLocality: string;
  urgencyLevel: 'CRITICAL' | 'URGENT' | 'ROUTINE';
  status: 'OPEN' | 'FULFILLED' | 'CANCELLED';
  isVerified: boolean;
  notes?: string;
  createdAt: string;
}

export type CampaignCategory =
  | 'NEEDY_INDIVIDUAL'
  | 'SOCIAL_ORGANIZATION'
  | 'BADNAGAR_PUBLIC_WORK'
  | 'MONTHLY_MEMBERSHIP';

export interface CampaignExpense {
  id: string;
  campaignId: string;
  amount: number;
  purpose: string;
  receiptNumber: string;
  verifiedBy: string;
  spentAt: string;
}

export interface DonationTransaction {
  id: string;
  receiptNumber: string;
  campaignId: string;
  campaignTitle: string;
  donorName: string;
  donorMobile: string;
  amount: number;
  isAnonymous: boolean;
  status: 'SUCCESS' | 'PENDING' | 'FAILED';
  paymentGateway: string;
  gatewayPaymentId?: string;
  createdAt: string;
}

export interface DonationCampaign {
  id: string;
  title: string;
  slug: string;
  description: string;
  category: CampaignCategory;
  targetAmount: number;
  collectedAmount: number;
  beneficiaryName: string;
  wardLocality: string;
  beneficiaryAccountVerified: boolean;
  isApproved: boolean;
  startDate: string;
  endDate?: string;
  expenses: CampaignExpense[];
  donorCount: number;
  createdAt: string;
}

export interface ItemFeedbackReview {
  id: string;
  userId: string;
  username?: string;
  userName: string;
  userMobile?: string;
  rating: number; // 1 to 5 stars
  comment: string;
  visitType?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface BusinessProduct {
  id: string;
  name: string;
  price?: string;
  description: string;
  imageUrl?: string;
  images?: string[];
  category?: string;
  inStock?: boolean;
  isHidden?: boolean;
  addedBy?: string;
  lockedPermanent?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface BusinessListing {
  id: string;
  businessName: string;
  ownerName: string;
  proprietorPhotoUrl?: string;
  category: string;
  description: string;
  address: string;
  wardLocality?: string;
  contactNumber: string;
  contactNumbers?: string[];
  openingHours: string;
  mapUrl?: string;
  locationLat?: number;
  locationLng?: number;
  isVerified: boolean;
  isFeatured: boolean;
  imageUrl?: string;
  images?: string[];
  reviews?: ItemFeedbackReview[];
  ownerMobile?: string;
  ownerUsername?: string;
  ownerUserId?: string;
  isOwnerPromoted?: boolean;
  promotedAt?: string;
  promotedBy?: string;
  products?: BusinessProduct[];
  deletedProductIds?: string[];
  isHidden?: boolean;
  addedByAdmin?: boolean;
  lockedByAdmin?: boolean;
  selfListed?: boolean;
  approvalStatus?: 'APPROVED' | 'PENDING_PAYMENT' | 'PENDING_APPROVAL' | 'REJECTED';
  membershipId?: string;
  membershipReceiptNumber?: string;
  membershipUtrNumber?: string;
  approvedAt?: string;
  approvedBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface NewsArticle {
  id: string;
  title: string;
  content: string;
  category: 'नगर समाचार' | 'मंडी भाव' | 'प्रशासनिक सूचना' | 'धार्मिक एवं उत्सव';
  publishedAt: string;
  authorName: string;
  isUrgentNotice?: boolean;
  imageUrl?: string;
}

export type DeletedBackupItemType =
  | 'COMPLAINT'
  | 'NEWS'
  | 'JOB'
  | 'VOLUNTEER'
  | 'TEMPLE'
  | 'FOOD'
  | 'GAURAV'
  | 'DIRECTORY'
  | 'CONTACT'
  | 'SOCIAL_POST'
  | 'SOCIAL_STORY'
  | 'HOSPITAL'
  | 'DEV_DARSHAN'
  | 'DEV_DARSHAN_PROMOTER'
  | 'BLOOD_DONOR'
  | 'BLOOD_REQUEST'
  | 'SAHYOG_CAMPAIGN'
  | 'SAHYOG_TRANSACTION'
  | 'POLL'
  | 'OPINION'
  | 'ASSISTANCE'
  | 'LOST_FOUND'
  | 'MANDI_ITEM'
  | 'MEMBERSHIP'
  | 'NOTIFICATION'
  | 'NEWSPAPER'
  | 'NEWSPAPER_EDITION'
  | 'AVASHYAKTA'
  | 'TRANSPORT'
  | 'RENTAL_ITEM'
  | 'RENTAL_CATEGORY'
  | 'USER_ACCOUNT'
  | 'CUSTOM_SECTION'
  | 'OTHER';

export interface DeletedItemBackup {
  id: string;
  itemType: DeletedBackupItemType;
  itemTypeLabel: string;
  title: string;
  subtitle?: string;
  data: any;
  deletedAt: string;
  deletedBy?: string;
}

export interface MandiBhavItem {
  id?: string;
  commodity: string;
  variety: string;
  minPrice: number;
  maxPrice: number;
  modalPrice: number;
  unit: string;
  arrivals?: string;
  trend?: 'UP' | 'DOWN' | 'STABLE';
  lastUpdated?: string;
}

export interface MandiDailySnapshot {
  date: string; // YYYY-MM-DD (IST)
  rates: MandiBhavItem[];
  notice?: string;
  lastUpdatedIso: string;
  updatedBy?: string;
}

export interface MandiNotice {
  noticeText: string;
  updatedAt: string;
  updatedBy: string;
}

export interface ImportantContact {
  id: string;
  organizationName: string;
  department: string;
  category: 'POLICE' | 'HOSPITAL' | 'AMBULANCE' | 'FIRE' | 'MUNICIPAL' | 'ADMINISTRATION' | 'UTILITY';
  phoneNumber: string;
  alternatePhone?: string;
  address: string;
  isAvailable24x7: boolean;
  lastVerifiedAt: string;
}

export type HospitalAvailabilityStatus = 'OPEN_24X7' | 'OPEN_NOW' | 'ON_CALL' | 'CLOSED';

export interface HospitalDoctor {
  id: string;
  name: string;
  degree: string;
  specialty?: string;
  visitingTime: string;
  photoUrl?: string;
  isVerified?: boolean;
  reviews?: ItemFeedbackReview[];
}

export interface DevDarshanPromoterAssignment {
  id: string;
  userId?: string;
  userName: string;
  userMobile?: string;
  username?: string;
  templeName: string;
  templeAddress: string;
  defaultCaption?: string;
  assignedByName?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface DevDarshanEntry {
  id: string;
  templeName: string;
  templeAddress: string;
  photoUrl: string;
  photoUrls?: string[]; // 1 से अधिक स्थाई दर्शन फोटो
  caption?: string;
  darshanDateLabel: string;
  darshanDateIso: string;
  uploadedByName?: string;
  uploadedByUserId?: string;
  uploadedByMobile?: string;
  uploadedByUsername?: string;
  uploadedByRole?: 'ADMIN' | 'PROMOTER';
  promoterAssignmentId?: string;
  isPermanent?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface HospitalListing {
  id: string;
  name: string;
  hospitalType: string;
  chiefDoctor?: string;
  phoneNumber: string;
  emergencyPhone?: string;
  whatsappNumber?: string;
  area?: string;
  address: string;
  landmark?: string;
  mapUrl?: string;
  latitude?: number;
  longitude?: number;
  availabilityStatus: HospitalAvailabilityStatus;
  opdTimings?: string;
  isOpen24x7: boolean;
  bedsAvailable: boolean;
  bedCapacityLabel?: string;
  icuAvailable: boolean;
  doctorAvailableNow: boolean;
  ambulanceReady: boolean;
  ayushmanAccepted: boolean;
  pharmacy24x7: boolean;
  facilities: string[];
  specialties: string[];
  doctors?: HospitalDoctor[];
  reviews?: ItemFeedbackReview[];
  consultationFee?: string;
  paymentModes: string[];
  photoUrl?: string;
  notes?: string;
  promoterUserId?: string;
  promoterName?: string;
  promoterUsername?: string;
  promoterMobile?: string;
  promoterAssignedAt?: string;
  isHidden?: boolean;
  selfListed?: boolean;
  approvalStatus?: 'APPROVED' | 'PENDING_PAYMENT' | 'PENDING_APPROVAL' | 'REJECTED';
  membershipId?: string;
  membershipReceiptNumber?: string;
  membershipUtrNumber?: string;
  approvedAt?: string;
  approvedBy?: string;
  submittedByUserId?: string;
  submittedByName?: string;
  submittedByMobile?: string;
  submittedByUsername?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CivicPoll {
  id: string;
  question: string;
  category: string;
  options: { id: number; text: string; votes: number }[];
  totalVotes: number;
  userVotedOption?: number;
  endDate: string;
  isActive: boolean;
}

export interface SocialAssistanceRequest {
  id: string;
  requesterName: string;
  contactNumber: string;
  assistanceType: 'चिकित्सा सहायता' | 'राशन व भोजन' | 'शिक्षा व पाठ्य सामग्री' | 'वृद्धजन सहायता' | 'अन्य';
  wardLocality: string;
  address?: string;
  description: string;
  imageUrl?: string;
  urgency: 'HIGH' | 'NORMAL';
  status: 'PENDING' | 'IN_PROCESS' | 'FULFILLED';
  authorUserId?: string;
  authorMobile?: string;
  authorUsername?: string;
  createdAt: string;
}

export interface CitizenOpinion {
  id: string;
  authorUserId?: string;
  authorName: string;
  authorUsername?: string;
  mobile: string;
  wardLocality: string;
  topic: string;
  opinion: string;
  likes: number;
  createdAt: string;
}

export interface JobListing {
  id: string;
  entryType?: 'JOB_OFFER' | 'JOB_SEEKER';
  title: string;
  businessOrEmployer: string;
  jobType: string;
  location: string;
  salaryRange: string;
  contactNumber: string;
  description: string;
  qualification?: string;
  experience?: string;
  resumeDetails?: string;
  resumeFileName?: string;
  resumeData?: string;
  resumeFileSize?: string;
  imageUrl?: string;
  authorUserId?: string;
  authorMobile?: string;
  authorUsername?: string;
  authorName?: string;
  createdAt: string;
}

export interface VolunteerRegistration {
  id: string;
  fullName: string;
  mobile: string;
  wardLocality: string;
  preferredSeva: string[];
  availability: string;
  pastExperience?: string;
  authorUserId?: string;
  authorMobile?: string;
  authorUsername?: string;
  createdAt: string;
}

export interface LostFoundItem {
  id: string;
  type: 'LOST' | 'FOUND';
  title: string;
  category: 'दस्तावेज (आधार/वोटर)' | 'चाबी / पर्स' | 'वाहन' | 'मोबाइल' | 'मवेशी / पालतू' | 'अन्य';
  locality: string;
  ward?: string;
  address?: string;
  description: string;
  contactName: string;
  contactNumber: string;
  date: string;
  imageUrl?: string;
  status: 'OPEN' | 'RESOLVED';
  authorUserId?: string;
  authorMobile?: string;
  authorUsername?: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  adminId: string;
  adminName: string;
  role: AppRole;
  action: string;
  targetEntity: string;
  targetId: string;
  details: string;
  ipAddress: string;
  createdAt: string;
}

export interface FamousTemple {
  id: string;
  name: string;
  deity: string;
  historyAndSignificance: string;
  timing: string;
  address: string;
  specialFestivals: string;
  imageUrl?: string;
  images?: string[];
  mapLocation?: string;
  isHidden?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface FamousFoodShop {
  id: string;
  shopName: string;
  famousItem: string;
  category: 'नाश्ता व स्नैक्स' | 'मिठाई व पेड़ा' | 'भोजन व थाली' | 'चाट व नमकीन' | 'अन्य';
  description: string;
  priceRange: string;
  timing: string;
  address: string;
  contactNumber?: string;
  imageUrl?: string;
  images?: string[];
  isHidden?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface SocialPostComment {
  id: string;
  authorName: string;
  authorUsername?: string;
  authorMobile?: string;
  authorUserId?: string;
  content: string;
  createdAt: string;
}

export type PostReactionType = 'LIKE' | 'LOVE' | 'HAHA' | 'WOW' | 'SAD' | 'ANGRY';

export interface SocialPostReport {
  id: string;
  postId: string;
  reporterName: string;
  reporterMobile?: string;
  reason: string;
  details?: string;
  status?: 'PENDING' | 'REVIEWED' | 'DISMISSED';
  createdAt: string;
}

export interface SocialPost {
  id: string;
  authorName: string;
  authorUsername?: string;
  authorMobile?: string;
  authorUserId?: string;
  authorAvatar?: string;
  wardLocality?: string;
  content: string;
  mediaType: 'TEXT' | 'IMAGE' | 'VIDEO';
  mediaUrl?: string;
  mediaUrls?: string[];
  likes: number;
  likedBy?: string[];
  reactions?: Record<string, PostReactionType>;
  comments: SocialPostComment[];
  isVerifiedCitizen?: boolean;
  isPinned?: boolean;
  pinnedAt?: string;
  pinnedUntil?: string;
  pinnedDurationLabel?: string;
  pinDurationLabel?: string;
  savedBy?: string[];
  reports?: SocialPostReport[];
  sharedBusinessId?: string;
  visibility?: 'PUBLIC' | 'PRIVATE';
  sourceModule?: string;
  sourceItemId?: string;
  sourceLabel?: string;
  sourceTab?: string;
  createdAt: string;
  updatedAt?: string;
}

export type FriendRequestStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED';

export interface FriendRequestRecord {
  id: string;
  fromUserId: string;
  fromName: string;
  fromMobile: string;
  fromHideMobile?: boolean;
  fromUsername?: string;
  fromAvatarUrl?: string;
  fromWardLocality?: string;
  toUserId: string;
  toName: string;
  toMobile: string;
  toHideMobile?: boolean;
  toUsername?: string;
  toAvatarUrl?: string;
  toWardLocality?: string;
  status: FriendRequestStatus;
  createdAt: string;
  updatedAt: string;
}

export interface PublicUserSearchProfile {
  id: string;
  fullName: string;
  username?: string;
  mobile: string;
  hideMobile?: boolean;
  wardLocality: string;
  avatarUrl?: string;
  bloodGroup?: string;
  friendshipStatus: 'SELF' | 'NONE' | 'PENDING_SENT' | 'PENDING_RECEIVED' | 'FRIENDS';
  requestId?: string;
}

export interface ConnectedFriendProfile {
  userId: string;
  fullName: string;
  mobile: string;
  hideMobile?: boolean;
  username?: string;
  avatarUrl?: string;
  wardLocality?: string;
  connectedAt: string;
  requestId: string;
}

export interface FriendshipState {
  friends: ConnectedFriendProfile[];
  incomingRequests: FriendRequestRecord[];
  outgoingRequests: FriendRequestRecord[];
}

export interface SocialStory {
  id: string;
  authorName: string;
  authorUsername?: string;
  authorMobile?: string;
  authorUserId?: string;
  wardLocality?: string;
  imageUrl: string;
  caption?: string;
  isSuperAdmin?: boolean;
  viewsCount: number;
  likes: number;
  likedBy?: string[];
  createdAt: string;
  expiresAt: string;
}

export interface AppNotification {
  id: string;
  type:
    | 'POST_LIKE'
    | 'POST_COMMENT'
    | 'COMPLAINT_LIKE'
    | 'COMPLAINT_COMMENT'
    | 'SUPER_ADMIN_POST'
    | 'SUPER_ADMIN_NEWS'
    | 'SECTION_ENTRY'
    | 'BUSINESS_FEEDBACK'
    | 'BLOOD_URGENT_ALERT'
    | 'BLOOD_DONOR_LOCALITY_ALERT'
    | 'FRIEND_REQUEST'
    | 'FRIEND_REQUEST_ACCEPTED';
  title: string;
  message: string;
  actorName: string;
  targetType: 'USER' | 'ALL' | 'ADMIN';
  notifyAdmin?: boolean;
  targetMobile?: string;
  targetMobiles?: string[];
  targetUsername?: string;
  targetUsernames?: string[];
  targetUserId?: string;
  targetName?: string;
  sectionName?: string;
  referenceId?: string;
  referenceTab?: string;
  readBy: string[];
  createdAt: string;
}

export type MembershipType = 'INDIVIDUAL' | 'BUSINESS';

export interface MembershipRules {
  individualRules: string;
  businessRules: string;
  isCustomized?: boolean;
  updatedAt: string;
  updatedBy?: string;
}

export interface BarnagarNewspaperEdition {
  id: string;
  title: string;
  date: string;
  folderName?: string;
  journalistName?: string;
  description?: string;
  extractedHeadings?: string[];
  imageUrl?: string;
  images?: string[];
  pdfUrl?: string;
  externalUrl?: string;
  postedToFeed?: boolean;
  socialPostId?: string;
  createdAt: string;
}

export interface BarnagarNewspaperSection {
  id: string;
  name: string;
  journalistName?: string;
  assignedJournalistId?: string;
  journalistUsername?: string;
  journalistMobile?: string;
  tagline?: string;
  bureauContact?: string;
  epaperUrl?: string;
  accentColor?: string;
  order: number;
  dateFolderNames?: Record<string, string>;
  editions: BarnagarNewspaperEdition[];
  createdAt: string;
  updatedAt?: string;
}

export interface BarnagarGauravField {
  id: string;
  label: string;
  value: string;
}

export interface BarnagarGaurav {
  id: string;
  name: string;
  titleOrAchievement: string;
  category: string;
  biographyAndContribution: string;
  wardOrLocation?: string;
  awardYear?: string;
  contactOrReference?: string;
  customFields?: BarnagarGauravField[];
  imageUrl: string;
  images?: string[];
  isHidden?: boolean;
  createdAt: string;
  updatedAt?: string;
}


export interface HomeSearchBarConfig {
  enabled: boolean;
  placeholder: string;
  size: 'COMPACT' | 'MEDIUM' | 'LARGE';
  width: 'FULL' | 'MEDIUM' | 'COMPACT';
  align: 'LEFT' | 'CENTER' | 'RIGHT';
  theme: 'BLUE' | 'ORANGE' | 'EMERALD' | 'DARK';
  updatedAt?: string;
}

export interface SansthaMember {
  id: string;
  membershipNumber: string;
  type: MembershipType;
  userId?: string;
  username?: string;
  fullName: string;
  dob?: string;
  work?: string;
  mobile: string;
  wardLocality: string;
  bloodGroup?: string;
  email?: string;
  shopName?: string;
  ownerName?: string;
  shopAddress?: string;
  amountPaid?: number;
  utrNumber?: string;
  paymentMethod?: 'UPI_APP' | 'QR_CODE';
  receiptNumber?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface AvashyaktaCustomField {
  id: string;
  label: string;
  value: string;
}

export interface AvashyaktaProfilePost {
  id: string;
  title: string;
  description: string;
  priceOrRate?: string;
  images: string[];
  createdAt: string;
  updatedAt?: string;
}

export interface AvashyaktaWorkerProfile {
  id: string;
  name: string;
  category: string;
  experience: string;
  ward?: string;
  address: string;
  mobile: string;
  whatsapp?: string;
  visitingCharge?: string;
  availability?: string;
  skills?: string;
  description?: string;
  imageUrl?: string;
  galleryImages?: string[];
  profilePosts?: AvashyaktaProfilePost[];
  ownerUserId?: string;
  ownerMobile?: string;
  ownerUsername?: string;
  isVerified?: boolean;
  customFields?: AvashyaktaCustomField[];
  reviews?: ItemFeedbackReview[];
  isHidden?: boolean;
  selfListed?: boolean;
  approvalStatus?: 'APPROVED' | 'PENDING_PAYMENT' | 'PENDING_APPROVAL' | 'REJECTED';
  membershipId?: string;
  membershipReceiptNumber?: string;
  membershipUtrNumber?: string;
  approvedAt?: string;
  approvedBy?: string;
  submittedByUserId?: string;
  submittedByName?: string;
  submittedByMobile?: string;
  submittedByUsername?: string;
  displayOrder?: number;
  createdAt: string;
  updatedAt?: string;
}

export interface SansthaSocialChannel {
  id: string;
  platform: string;
  pageName: string;
  handle: string;
  url: string;
  description: string;
  isHidden?: boolean;
}

export interface SansthaPillarItem {
  id: string;
  title: string;
  description: string;
  isHidden?: boolean;
}

export interface SansthaCustomSection {
  id: string;
  heading: string;
  content: string;
  isHidden?: boolean;
}

export interface AboutSansthaData {
  organizationName: string;
  tagline: string;
  establishedNote: string;
  introParagraph: string;
  detailedHistoryAndPurpose: string;
  visionMissionPoints: string[];
  pillars: SansthaPillarItem[];
  socialMediaHeading: string;
  socialMediaDescription: string;
  socialChannels: SansthaSocialChannel[];
  citizenAppealText: string;
  officeAddress: string;
  contactPhone: string;
  contactEmail: string;
  customSections: SansthaCustomSection[];
  hiddenBlocks?: string[];
  blockTitles?: Record<string, string>;
  blockOrder?: string[];
  isCustomized?: boolean;
  updatedAt: string;
  updatedBy?: string;
}

export interface CustomSubSectionItem {
  id: string;
  title: string;
  subtitle?: string;
  description: string;
  imageUrl?: string;
  contactPhone?: string;
  linkUrl?: string;
  linkLabel?: string;
  isHidden?: boolean;
  createdAt: string;
}

export interface CustomSubSection {
  id: string;
  parentSectionId: string;
  title: string;
  subtitle?: string;
  content?: string;
  position: 'TOP' | 'BOTTOM';
  accentColor?: 'blue' | 'orange' | 'emerald' | 'amber' | 'purple' | 'rose' | 'indigo' | 'teal';
  isHidden?: boolean;
  order: number;
  items: CustomSubSectionItem[];
  createdAt: string;
  updatedAt?: string;
}

export interface CustomMainSection {
  id: string;
  title: string;
  navLabel: string;
  subtitle?: string;
  description?: string;
  iconName?: string;
  accentColor?: 'blue' | 'orange' | 'emerald' | 'amber' | 'purple' | 'rose' | 'indigo' | 'teal';
  showInHomeGrid: boolean;
  showInHeaderNav: boolean;
  isHidden?: boolean;
  order: number;
  createdAt: string;
  updatedAt?: string;
}

export interface SectionOverrideMeta {
  sectionId: string;
  title?: string;
  navLabel?: string;
  subtitle?: string;
  badgeText?: string;
  bannerNotice?: string;
  isHidden?: boolean;
}

export interface SectionArchitectureConfig {
  sectionOverrides: Record<string, SectionOverrideMeta>;
  hiddenSubSections: string[];
  hiddenHeaderNavIds?: string[];
  extraHeaderNavIds?: string[];
  bottomNavItems?: string[];
  subSectionTitles: Record<string, string>;
  subSectionOrder?: Record<string, string[]>;
  customMainSections: CustomMainSection[];
  customSubSections: CustomSubSection[];
  isCustomized?: boolean;
  updatedAt: string;
  updatedBy?: string;
}

export type TransportMode = 'BUS' | 'TRAIN' | 'OUTSTATION_BUS';

export interface TransportTimetableItem {
  id: string;
  mode: TransportMode; // 'BUS' | 'TRAIN' | 'OUTSTATION_BUS'
  originCity?: string; // बाहरी बस किस शहर से बड़नगर के लिए मिलती है (उदा. उज्जैन, इंदौर, रतलाम, बदनावर)
  vehicleName: string; // बस का नाम / ट्रेन का नाम (कहाँ से कहाँ तक)
  departureTime: string; // प्रस्थान का समय (शहर से छूटने या बड़नगर समय)
  serviceType: string; // लोकल / फास्ट / स्लीपर
  routeStops: string[]; // कहाँ-कहाँ जाती है (स्टॉपेज की लिस्ट)
  trainNumber?: string; // गाड़ी नं. (जैसे 20958, 19334)
  direction?: 'UP' | 'DOWN'; // UP = अप गाड़ी (रतलाम-बड़नगर-इन्दौर), DOWN = डाउन गाड़ी (इन्दौर-बड़नगर-रतलाम)
  ratlamTime?: string; // रतलाम समय
  barnagarArrivalTime?: string; // बड़नगर आगमन समय (ARR.)
  barnagarTime?: string; // बड़नगर प्रस्थान समय (DEP.) / बड़नगर पहुँचने का समय
  indoreTime?: string; // इन्दौर समय
  runningDays?: string; // स्थिति / दिन (प्रतिदिन / सोम, मंगल आदि)
  operatorOrNumber?: string; // बस ऑपरेटर या ट्रेन नंबर (वैकल्पिक)
  contactNumber?: string; // पूछताछ नंबर (वैकल्पिक)
  notes?: string; // विशेष टिप्पणी (वैकल्पिक)
  sortOrder?: number; // एडमिन द्वारा ऊपर-नीचे (क्रम) सेट करने हेतु
  isHidden?: boolean;
  addedBy?: string;
  addedByMobile?: string;
  addedByUsername?: string;
  addedByUserId?: string;
  addedByWard?: string;
  addedByRole?: string;
  lockedPermanent?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export type SocialPlatformType =
  | 'facebook'
  | 'whatsapp'
  | 'instagram'
  | 'youtube'
  | 'twitter'
  | 'threads'
  | 'telegram'
  | 'website';

export interface FooterSocialLink {
  id: string;
  platform: SocialPlatformType;
  label: string;
  accountName: string;
  url: string;
  enabled: boolean;
  order: number;
}

export interface FooterSocialConfig {
  schemaVersion?: number;
  heading: string;
  subtext?: string;
  links: FooterSocialLink[];
  isCustomized?: boolean;
  updatedAt?: string;
  updatedBy?: string;
}

export interface RentalCategorySubSection {
  id: string;
  title: string;
  subtitle?: string;
  iconKey?: string;
  order: number;
  isHidden?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface RentalItem {
  id: string;
  categoryId: string;
  categoryTitle?: string;
  title: string;
  rentPrice: string;
  rentUnit: string;
  securityDeposit?: string;
  locationOrWard: string;
  ownerName: string;
  contactNumber: string;
  alternateContact?: string;
  description: string;
  images?: string[];
  imageUrl?: string;
  isAvailable: boolean;
  isHidden?: boolean;
  addedBy?: string;
  addedByMobile?: string;
  addedByUsername?: string;
  addedByUserId?: string;
  selfListed?: boolean;
  approvalStatus?: 'APPROVED' | 'PENDING_PAYMENT' | 'PENDING_APPROVAL' | 'REJECTED';
  membershipId?: string;
  membershipReceiptNumber?: string;
  membershipUtrNumber?: string;
  approvedAt?: string;
  approvedBy?: string;
  submittedByUserId?: string;
  submittedByName?: string;
  submittedByMobile?: string;
  submittedByUsername?: string;
  createdAt: string;
  updatedAt?: string;
}

export type AdBannerPlacementZone = 'PAGE_TOP' | 'HOME_MIDDLE' | 'PAGE_BOTTOM';
export type AdBannerAlign = 'left' | 'center' | 'right';

export interface AdBannerItem {
  id: string;
  title: string;
  imageUrl: string;
  linkUrl?: string;
  placementZone: AdBannerPlacementZone;
  targetPage: string; // 'all' | 'home' | 'news' | 'transport' | 'directory' | 'rentals' | 'newspapers' | etc.
  widthPercent: number; // 20 - 100
  heightPx: number; // 60 - 520 (used when !autoHeight or as max height)
  autoHeight: boolean;
  fitMode: 'contain' | 'cover';
  horizontalAlign: AdBannerAlign;
  offsetXPx: number; // -150 to +150
  marginTopPx: number; // 0 to 80
  marginBottomPx: number; // 0 to 80
  borderRadiusPx: number; // 0 to 32
  showAdBadge: boolean;
  sortOrder: number;
  isHidden?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface AdBannersConfig {
  items: AdBannerItem[];
  isCustomized?: boolean;
  updatedAt: string;
  updatedBy?: string;
}

export interface BannedUserRecord {
  userId?: string;
  mobile?: string;
  username?: string;
  email?: string;
  fullName?: string;
  reason?: string;
  bannedAt: string;
  bannedBy?: string;
}

export interface DeletedUserRecord {
  userId?: string;
  mobile?: string;
  username?: string;
  email?: string;
  fullName?: string;
  deletedAt: string;
  deletedBy?: string;
}

export interface UserModerationConfig {
  bannedUsers: BannedUserRecord[];
  deletedUsers: DeletedUserRecord[];
  isCustomized?: boolean;
  updatedAt: string;
  updatedBy?: string;
}

export interface AppInstallRecord {
  deviceId: string;
  deviceType: 'MOBILE' | 'TABLET' | 'DESKTOP';
  os: 'ANDROID' | 'IOS' | 'WINDOWS' | 'MACOS' | 'LINUX' | 'OTHER';
  browser: string;
  deviceLabel: string;
  installSource: 'PWA_PROMPT' | 'STANDALONE_LAUNCH' | 'IOS_PROFILE' | 'ANDROID_TWA';
  screenSize?: string;
  userId?: string;
  userName?: string;
  userMobile?: string;
  wardLocality?: string;
  installedAt: string;
  lastActiveAt: string;
  openCount: number;
}

export interface AppInstallSummary {
  totalMobileInstalls: number;
  totalInstalls: number;
  androidCount: number;
  iosCount: number;
  tabletCount: number;
  desktopCount: number;
  installedToday: number;
  activeLast24h: number;
  activeLast7d: number;
  devices: AppInstallRecord[];
  updatedAt?: string;
}

export type RightMenuBlockId = 'search' | 'profile' | 'view_mode' | 'messenger' | 'ai_hub' | 'favorites';

export interface RightMenuDrawerConfig {
  enabled: boolean;
  menuTitle: string;
  itemOrder: RightMenuBlockId[];
  showSearch: boolean;
  searchTitle: string;
  showProfile: boolean;
  profileTitle: string;
  showViewMode: boolean;
  viewModeTitle: string;
  showMessenger: boolean;
  messengerTitle: string;
  showAiHub: boolean;
  aiHubTitle: string;
  showFavorites: boolean;
  favoritesTitle: string;
  defaultFavoriteSections: string[];
  allowUserCustomFavorites: boolean;
  maxFavorites: number;
  updatedAt?: string;
}

export interface MessengerUserSummary {
  id: string;
  username: string;
  fullName: string;
  wardLocality: string;
  avatarUrl?: string;
  role?: AppRole;
  isOnline?: boolean;
}

export interface MessengerMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderUsername?: string;
  senderAvatar?: string;
  recipientId: string;
  text: string;
  createdAt: string;
  readBy: string[];
}

export interface MessengerConversationSummary {
  conversationId: string;
  peer: MessengerUserSummary;
  lastMessage: MessengerMessage | null;
  unreadCount: number;
  updatedAt: string;
}

export type LegalPageKey = 'privacy' | 'terms' | 'disclaimer';

export interface LegalPageSection {
  id: string;
  heading: string;
  body: string;
}

export interface LegalPageDocument {
  title: string;
  englishTitle: string;
  subtitle: string;
  lastUpdatedLabel: string;
  contactEmail?: string;
  contactPhone?: string;
  contactAddress?: string;
  sections: LegalPageSection[];
}

export interface LegalPagesConfig {
  privacy: LegalPageDocument;
  terms: LegalPageDocument;
  disclaimer: LegalPageDocument;
  isCustomized?: boolean;
  updatedAt?: string;
  updatedBy?: string;
}

export interface BloodDonorCallLog {
  id: string;
  donorId: string;
  donorName: string;
  donorBloodGroup: string;
  donorWard?: string;
  donorMobileMasked: string;
  callerUserId: string;
  callerName: string;
  callerMobile: string;
  callerUsername?: string;
  reason: string;
  note?: string;
  calledAt: string;
}

export interface BloodDonorCallerSummary {
  callerKey: string;
  callerUserId: string;
  callerName: string;
  callerMobile: string;
  callerUsername?: string;
  totalCalls: number;
  uniqueDonorsCalled: number;
  lastCalledAt: string;
  calledDonors: Array<{
    donorId: string;
    donorName: string;
    donorBloodGroup: string;
    reason: string;
    calledAt: string;
  }>;
}

export type SelfListingModuleKey = 'directory' | 'hospitals' | 'rentals' | 'avashyakta';

export type AbandonedDraftModuleKey =
  | SelfListingModuleKey
  | 'sahyog_individual'
  | 'sahyog_business';

export type AbandonedDraftStage = 'HALF_FILLED_FORM' | 'LEFT_SAHYOG_FORM';

export interface PendingListingForSahyog {
  module: SelfListingModuleKey;
  requiredMembershipType: 'INDIVIDUAL' | 'BUSINESS';
  itemId: string;
  title: string;
  category?: string;
  ownerName?: string;
  address?: string;
  contactNumber?: string;
  createdAt?: string;
}

export interface AbandonedFormDraft {
  id: string;
  draftKey: string;
  module: AbandonedDraftModuleKey;
  moduleLabel: string;
  stage: AbandonedDraftStage;
  userId: string;
  userName: string;
  username?: string;
  userMobile?: string;
  userEmail?: string;
  userWard?: string;
  linkedItemId?: string;
  linkedTitle?: string;
  formData: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}



