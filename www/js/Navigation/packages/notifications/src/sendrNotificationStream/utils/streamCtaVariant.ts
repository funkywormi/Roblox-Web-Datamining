export const getStreamCtaVariant = (variant: string | undefined, treatment: boolean) => {
  if (!treatment) {
    return undefined;
  }
  switch (variant) {
    case "soft_emphasis":
      return "SoftEmphasis";
    case "standard":
      return "Standard";
    case "alert":
      return "Alert";
    default:
      return undefined;
  }
};
