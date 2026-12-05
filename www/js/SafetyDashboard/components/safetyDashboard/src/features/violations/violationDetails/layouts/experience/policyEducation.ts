import {
  POLICY_EDUCATION_CONTENT_REGISTRY,
  type PolicyEducationContent,
} from "@rbx/not-approved-page-ui";

/**
 * The policy education the Not Approved Page shows for a violation's abuse type translation key.
 * It stays keyed by translation key, because that is how the Not Approved Page's registry is keyed.
 */
export const getPolicyEducation = (translationKey: string): PolicyEducationContent | undefined =>
  Object.hasOwn(POLICY_EDUCATION_CONTENT_REGISTRY, translationKey)
    ? POLICY_EDUCATION_CONTENT_REGISTRY[translationKey]
    : undefined;

/**
 * Each community standard's section on the Community Standards page. The anchors come from the
 * English headings, so in other languages the link opens the top of the page.
 */
const COMMUNITY_STANDARDS_SECTION = {
  ADVERTISING: "advertising",
  CHEATING_AND_SCAMS: "cheating-and-scams",
  CHILD_EXPLOITATION: "child-exploitation",
  DIRECTING_USERS_OFF_PLATFORM: "directing-users-off-platform",
  HARASSMENT_AND_DISCRIMINATION: "harassment-and-discrimination",
  HARMFUL_OFF_PLATFORM_SPEECH_OR_BEHAVIOR: "harmful-off-platform-speech-or-behavior",
  ILLEGAL_AND_REGULATED_GOODS_AND_ACTIVITIES: "illegal-and-regulated-goods-and-activities",
  INTELLECTUAL_PROPERTY_VIOLATIONS: "intellectual-property-violations",
  MISUSING_ROBLOX_SYSTEMS: "misusing-roblox-systems",
  POLITICAL_FIGURES_AND_ENTITIES: "political-figures-and-entities",
  PROFANITY: "profanity",
  REAL_WORLD_SENSITIVE_EVENTS: "real-world-sensitive-events",
  ROBLOX_ECONOMY: "roblox-economy",
  ROMANTIC_AND_SEXUAL_CONTENT: "romantic-and-sexual-content",
  SHARING_PERSONAL_INFORMATION: "sharing-personal-information",
  SPAM: "repetitive-and-misleading-content",
  SUICIDE_SELF_INJURY_AND_HARMFUL_BEHAVIOR: "suicide-self-injury-and-harmful-behavior",
  TERRORISM_AND_VIOLENT_EXTREMISM: "terrorism-and-violent-extremism",
  VIOLENT_CONTENT_AND_GORE: "violent-content-and-gore",
} as const;

/**
 * Each violation type's `community_standard` (without its `COMMUNITY_STANDARD_` prefix), keyed by
 * the violation type ID that `abuse_type_keys` is keyed by. It mirrors Trust & Safety's violation
 * type contract; keep it in step with it. Violation types the contract gives no community standard
 * (Other, Copyright Violation, Virtual Casino, Encouraging Dangerous Behavior), and sublabels, link
 * to the top of the Community Standards page.
 *
 * Source: https://sourcegraph.rbx.com/github.rbx.com/Roblox/service-contracts/-/blob/protos/roblox/trust_and_safety/trust_and_safety/v1/violation_type.proto
 */
const COMMUNITY_STANDARD_BY_VIOLATION_TYPE: Readonly<
  Record<string, keyof typeof COMMUNITY_STANDARDS_SECTION>
> = {
  VIOLATION_TYPE_ADVERTISING: "ADVERTISING",
  VIOLATION_TYPE_ASKING_FOR_PII: "SHARING_PERSONAL_INFORMATION",
  VIOLATION_TYPE_BULLYING_AND_HARASSMENT: "HARASSMENT_AND_DISCRIMINATION",
  VIOLATION_TYPE_CHARGEBACK: "ROBLOX_ECONOMY",
  VIOLATION_TYPE_CHEATING_AND_EXPLOITS: "CHEATING_AND_SCAMS",
  VIOLATION_TYPE_CHILD_ENDANGERMENT: "CHILD_EXPLOITATION",
  VIOLATION_TYPE_COMMERCE: "ROBLOX_ECONOMY",
  VIOLATION_TYPE_CONTESTS_AND_SWEEPSTAKES: "ILLEGAL_AND_REGULATED_GOODS_AND_ACTIVITIES",
  VIOLATION_TYPE_DATING_AND_ROMANTIC: "ROMANTIC_AND_SEXUAL_CONTENT",
  VIOLATION_TYPE_DIRECTING_USERS_OFF_PLATFORM: "DIRECTING_USERS_OFF_PLATFORM",
  VIOLATION_TYPE_DISCRIMINATION_AND_HATE: "HARASSMENT_AND_DISCRIMINATION",
  VIOLATION_TYPE_DISRUPTIVE_AUDIO: "MISUSING_ROBLOX_SYSTEMS",
  VIOLATION_TYPE_EXTORTION_AND_BLACKMAIL: "HARASSMENT_AND_DISCRIMINATION",
  VIOLATION_TYPE_ILLEGAL_AND_REGULATED: "ILLEGAL_AND_REGULATED_GOODS_AND_ACTIVITIES",
  VIOLATION_TYPE_IP_VIOLATION: "INTELLECTUAL_PROPERTY_VIOLATIONS",
  VIOLATION_TYPE_IRL_DANGEROUS_ACTIVITIES: "SUICIDE_SELF_INJURY_AND_HARMFUL_BEHAVIOR",
  VIOLATION_TYPE_MISLEADING_IMPERSONATION_MISREPRESENTATION: "HARASSMENT_AND_DISCRIMINATION",
  VIOLATION_TYPE_MISUSING_ROBLOX_SYSTEMS: "MISUSING_ROBLOX_SYSTEMS",
  VIOLATION_TYPE_OFF_PLATFORM_SPEECH_AND_BEHAVIOR: "HARMFUL_OFF_PLATFORM_SPEECH_OR_BEHAVIOR",
  VIOLATION_TYPE_POLITICAL_CONTENT: "POLITICAL_FIGURES_AND_ENTITIES",
  VIOLATION_TYPE_PROFANITY: "PROFANITY",
  VIOLATION_TYPE_REAL_WORLD_TRAGEDY: "REAL_WORLD_SENSITIVE_EVENTS",
  VIOLATION_TYPE_ROBLOX_ECONOMY: "ROBLOX_ECONOMY",
  VIOLATION_TYPE_SCAMS: "CHEATING_AND_SCAMS",
  VIOLATION_TYPE_SEXUAL_CONTENT: "ROMANTIC_AND_SEXUAL_CONTENT",
  VIOLATION_TYPE_SHARING_YOUR_OWN_PII: "SHARING_PERSONAL_INFORMATION",
  VIOLATION_TYPE_SPAM: "SPAM",
  VIOLATION_TYPE_SUICIDE_AND_SELF_HARM: "SUICIDE_SELF_INJURY_AND_HARMFUL_BEHAVIOR",
  VIOLATION_TYPE_THREATS_OF_VIOLENCE: "HARASSMENT_AND_DISCRIMINATION",
  VIOLATION_TYPE_THREATS_OR_ABUSE_OF_ROBLOX_EMPLOYEES_OR_AFFILIATES:
    "HARASSMENT_AND_DISCRIMINATION",
  VIOLATION_TYPE_TRADEMARK: "INTELLECTUAL_PROPERTY_VIOLATIONS",
  VIOLATION_TYPE_TVE: "TERRORISM_AND_VIOLENT_EXTREMISM",
  VIOLATION_TYPE_VIOLENT_CONTENT_AND_GORE: "VIOLENT_CONTENT_AND_GORE",
};

/** The Community Standards section for a violation type ID, e.g. `VIOLATION_TYPE_PROFANITY`. */
export const getCommunityStandardsSection = (violationType: string): string | undefined => {
  const communityStandard = Object.hasOwn(COMMUNITY_STANDARD_BY_VIOLATION_TYPE, violationType)
    ? COMMUNITY_STANDARD_BY_VIOLATION_TYPE[violationType]
    : undefined;
  return communityStandard && COMMUNITY_STANDARDS_SECTION[communityStandard];
};
