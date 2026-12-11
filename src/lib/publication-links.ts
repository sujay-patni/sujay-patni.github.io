import type { PublicationItem } from "@/types/portfolio";

const publishedUrls = new Map([
  ["Enhancing security through continuous biometric authentication using wearable sensors", "https://doi.org/10.1016/j.iot.2024.101374"],
  ["Energy-minimizing workload splitting and frequency selection for guaranteed performance over heterogeneous cores", "https://doi.org/10.1145/3632775.3661968"],
]);

export function getPublicationUrl(publication: PublicationItem): string | undefined {
  return publication.url || publishedUrls.get(publication.title);
}
