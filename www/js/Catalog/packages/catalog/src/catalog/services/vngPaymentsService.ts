import { type AxiosPromise } from "core-utilities";
import { get } from "@rbx/core-scripts/http";
import catalogConstants from "../constants/catalogConstants";

export type GetVngShopUrlResponse = {
  vngShopRedirectUrl: string;
};

class VngPaymentsService {
  static getVngShopSignedUrl(): AxiosPromise<GetVngShopUrlResponse> {
    return get<GetVngShopUrlResponse>(catalogConstants.endpoints.getSignedVngShopUrl);
  }
}

export default VngPaymentsService;
