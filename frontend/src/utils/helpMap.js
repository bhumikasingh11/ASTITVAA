import { isVerifiedOfficialResource } from "./offlineSafety.js";

export function getVerifiedMapResources(resources = []) {
  return resources.filter((resource) => {
    const verified = isVerifiedOfficialResource(resource);
    const hasValidCoordinates =
      Number.isFinite(resource.latitude) &&
      Number.isFinite(resource.longitude) &&
      resource.latitude >= -90 &&
      resource.latitude <= 90 &&
      resource.longitude >= -180 &&
      resource.longitude <= 180 &&
      ["official_published", "verified_address_derived"].includes(resource.coordinate_source);
    return verified && hasValidCoordinates;
  });
}
