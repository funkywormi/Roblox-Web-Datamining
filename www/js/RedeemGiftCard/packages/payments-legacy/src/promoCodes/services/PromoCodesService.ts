import { AxiosPromise } from "axios";
import { post } from "@rbx/core-scripts/http";
import getRedeemUrlConfig from "../constants/urlConstants";

const redeemPromoCode = <T = unknown>(pin: string): AxiosPromise<T> => {
  const urlConfig = getRedeemUrlConfig();
  const body = { code: pin };
  return post<T>(urlConfig, body);
};

export default redeemPromoCode;
