/** Asset policy education, as `Feature.NotApproved` keys of newline-separated text. */
type AssetPolicyEducationContent = {
  ruleDescription: string;
  ruleDescriptionBullets?: string;
};

const VIOLENT_CONTENT_AND_GORE_CONTENT: AssetPolicyEducationContent = {
  ruleDescription: "Description.RuleExpl.Asset.ViolentContent",
  ruleDescriptionBullets: "Description.RuleExpl.Blt.Asset.ViolentContent",
};

const DIRECTING_USERS_OFF_PLATFORM_CONTENT: AssetPolicyEducationContent = {
  ruleDescription: "Description.RuleExpl.Asset.OffPlatform",
  ruleDescriptionBullets: "Description.RuleExpl.Blt.Asset.OffPlatform",
};

const PII_CONTENT: AssetPolicyEducationContent = {
  ruleDescription: "Description.RuleExpl.Asset.PII",
  ruleDescriptionBullets: "Description.RuleExpl.Blt.Asset.PII",
};

const DATING_CONTENT: AssetPolicyEducationContent = {
  ruleDescription: "Description.RuleExpl.Asset.Dating",
  ruleDescriptionBullets: "Description.RuleExpl.Blt.Asset.Dating",
};

const SSH_AND_ILLEGAL_REGULATED_ACTIVITIES_CONTENT: AssetPolicyEducationContent = {
  ruleDescription: "Description.RuleExpl.Asset.SSHAndIllegalRegAct",
  ruleDescriptionBullets: "Description.RuleExpl.Blt.Asset.SSHAndIllegalRegAct",
};

/**
 * Asset policy education by abuse type: the violation type or sublabel ID in a violation's
 * `abuse_type_keys`. Mirrors each one's `asset_policy_education_content_ref` until the backend
 * serves it. Refs that point back at the player copy have no entry.
 *
 * Source: https://sourcegraph.rbx.com/github.rbx.com/Roblox/service-contracts/-/blob/protos/roblox/trust_and_safety/trust_and_safety/v1/policy_education_content.proto
 */
const ASSET_POLICY_EDUCATION_CONTENT_BY_ABUSE_TYPE: Readonly<
  Record<string, AssetPolicyEducationContent>
> = {
  VIOLATION_TYPE_ASKING_FOR_PII: PII_CONTENT,
  VIOLATION_TYPE_CONTESTS_AND_SWEEPSTAKES: SSH_AND_ILLEGAL_REGULATED_ACTIVITIES_CONTENT,
  VIOLATION_TYPE_DATING_AND_ROMANTIC: DATING_CONTENT,
  VIOLATION_TYPE_DIRECTING_USERS_OFF_PLATFORM: DIRECTING_USERS_OFF_PLATFORM_CONTENT,
  VIOLATION_TYPE_ENCOURAGING_DANGEROUS_BEHAVIOR: SSH_AND_ILLEGAL_REGULATED_ACTIVITIES_CONTENT,
  VIOLATION_TYPE_ILLEGAL_AND_REGULATED: SSH_AND_ILLEGAL_REGULATED_ACTIVITIES_CONTENT,
  VIOLATION_TYPE_IRL_DANGEROUS_ACTIVITIES: SSH_AND_ILLEGAL_REGULATED_ACTIVITIES_CONTENT,
  VIOLATION_TYPE_SEXUAL_CONTENT: DATING_CONTENT,
  VIOLATION_TYPE_SHARING_YOUR_OWN_PII: PII_CONTENT,
  VIOLATION_TYPE_SUICIDE_AND_SELF_HARM: SSH_AND_ILLEGAL_REGULATED_ACTIVITIES_CONTENT,
  VIOLATION_TYPE_VIOLENT_CONTENT_AND_GORE: VIOLENT_CONTENT_AND_GORE_CONTENT,
  VIOLATION_TYPE_VIRTUAL_CASINO: SSH_AND_ILLEGAL_REGULATED_ACTIVITIES_CONTENT,
  SUBLABEL_CONDO_GAME: DATING_CONTENT,
  SUBLABEL_CONDO_TEAM_TEST: DATING_CONTENT,
};

export default ASSET_POLICY_EDUCATION_CONTENT_BY_ABUSE_TYPE;
