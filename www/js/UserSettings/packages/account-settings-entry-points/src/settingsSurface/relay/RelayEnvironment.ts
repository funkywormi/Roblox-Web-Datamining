import {
  Environment,
  Network,
  RecordSource,
  Store,
  type FetchFunction,
  type GraphQLResponse,
  type IEnvironment,
} from "relay-runtime";
import environmentUrls from "@rbx/environment-urls";
import * as http from "@rbx/core-scripts/http";

const accountManagementGraphQLUrl = `${environmentUrls.apiGatewayUrl}/account-management-api/graphql`;

export const fetchFn: FetchFunction = async (request, variables) => {
  // Only stored documents are sent, by id: the gateway doesn't serve plain queries. The Upload
  // Stored Documents workflow registers every document and commits its id.
  // Mutations are POSTs so that writes are never cached or retried like reads.
  if (request.id && request.operationKind === "mutation") {
    const { data } = await http.post<GraphQLResponse>(
      {
        url: `${accountManagementGraphQLUrl}/${request.name}/${request.id}`,
        withCredentials: true,
      },
      { variables },
    );
    return data;
  }
  if (request.id) {
    const { data } = await http.get<GraphQLResponse>(
      {
        url: `${accountManagementGraphQLUrl}/${request.name}/${request.id}`,
        withCredentials: true,
      },
      { variables: JSON.stringify(variables) },
    );
    return data;
  }

  return Promise.reject(
    new Error(
      `${request.name} has no stored-document id; run \`pnpm relay:upload\` to register it`,
    ),
  );
};

/**
 * The `configName` of every environment that can serve the settings surfaces. A host's Relay
 * environment is used only when it has this name: another environment may not send this
 * package's stored documents, or may not send mutations as POSTs.
 */
export const settingsSurfaceEnvironmentName = "settingsSurface";

/**
 * A Relay environment that serves the settings surfaces. A host that mounts its own
 * `RelayEnvironmentProvider` with one shares its store with every surface on the page, so a write
 * on one surface updates the others and the host's own queries.
 */
export const createSettingsSurfaceEnvironment = ({
  isServer = false,
}: {
  /** For a server render: Relay then doesn't hold its queries for a later client render. */
  isServer?: boolean;
} = {}): Environment =>
  new Environment({
    configName: settingsSurfaceEnvironmentName,
    isServer,
    network: Network.create(fetchFn),
    store: new Store(new RecordSource()),
  });

/** Whether a host's environment can serve the settings surfaces. */
export const isSettingsSurfaceEnvironment = (environment: IEnvironment | undefined): boolean =>
  // `configName` is on the Environment class, not on the IEnvironment interface. Not `instanceof`:
  // a bundle can hold two copies of relay-runtime.
  environment != null &&
  "configName" in environment &&
  environment.configName === settingsSurfaceEnvironmentName;

let sharedEnvironment: Environment | undefined;

/**
 * The environment a surface uses when its host has none, made on first use. Every such surface in
 * the page shares it.
 */
export const getSharedSettingsSurfaceEnvironment = (): Environment => {
  sharedEnvironment ??= createSettingsSurfaceEnvironment();
  return sharedEnvironment;
};
