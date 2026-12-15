import * as httpService from '@rbx/core-scripts/http';
import { getParentInfoUrl } from '../utils/urlHelper';
import type { HttpFailure, LinkedParentsResponse } from '../ts';

function getParentInfo(): Promise<LinkedParentsResponse> {
  const url = getParentInfoUrl();
  return new Promise((resolve, reject) => {
    httpService.get<LinkedParentsResponse>(url).then(
      response => {
        resolve(response.data);
      },
      (errors: HttpFailure | undefined) => {
        if (errors?.data?.errors) {
          // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors
          reject(errors.data.errors);
        }
      }
    );
  });
}

export default getParentInfo;
