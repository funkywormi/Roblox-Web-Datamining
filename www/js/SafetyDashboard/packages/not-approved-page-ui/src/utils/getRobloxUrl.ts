import { useNotApprovedUIConfig } from "../providers/NotApprovedUIProvider";

export function useGetRobloxUrl(): (path: string) => string {
  const { websiteUrl } = useNotApprovedUIConfig();
  return (path: string) => `${websiteUrl}${path}`;
}

export default function getRobloxUrl(websiteUrl: string, path: string): string {
  return `${websiteUrl}${path}`;
}
