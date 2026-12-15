import environmentUrls from '@rbx/environment-urls';
import { Configuration } from '@rbx/clients';
import {
  AgreementsApi,
  HydratedAgreementWithHydratedTargetsResponse
} from '@rbx/clients/contentLicensingApi/v1';

/**
 * Client for the Content Licensing API
 * This replaces the Rights Management API for agreement/license/listing lookups
 * since licensing data has been migrated to content-licensing-service.
 */
class ContentLicensingClient {
  private api: AgreementsApi | undefined;

  private get agreementsApi(): AgreementsApi {
    this.api ??= new AgreementsApi(
      new Configuration({
        robloxSiteDomain: environmentUrls.domain,
        basePath: `${environmentUrls.apiGatewayUrl}/content-licensing-api`,
        credentials: 'include'
      })
    );
    return this.api;
  }

  /**
   * Get a hydrated agreement by accountId and agreementId.
   * Returns the agreement with license and listing data inline.
   * @param accountId - The accountId of the agreement owner
   * @param agreementId - The agreementId to fetch
   * @returns The hydrated agreement with license, listing, and targets
   */
  getAgreement(
    accountId: string,
    agreementId: string
  ): Promise<HydratedAgreementWithHydratedTargetsResponse> {
    return this.agreementsApi.agreementsGetAgreement({ accountId, agreementId });
  }
}

const contentLicensingClient = new ContentLicensingClient();

export default contentLicensingClient;
