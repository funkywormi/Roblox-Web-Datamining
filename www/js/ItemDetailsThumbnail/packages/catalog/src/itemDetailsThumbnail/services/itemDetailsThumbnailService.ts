import { type AxiosPromise, type AxiosResponse } from "core-utilities";
import { get, post } from "@rbx/core-scripts/http";
import { Thumbnail } from "roblox-thumbnails";
import { AccoutrementAsset } from "@rbx/legacy-webapp-types/Roblox";
import {
  isLayeredClothing,
  getLayeredClothingAssetOrder,
  getAssetTypeById,
} from "@rbx/avatar-common/accoutrement-rules";
import urlConfigs from "../constants/urlConfigs";
import { thumbnailConstants } from "../constants/itemDetailsThumbnailConstants";

export type TTryOnAsset = {
  id: number;
  assetType: number;
  meta?: {};
};

export type TAvatarResult = {
  scales: {
    height: number;
    width: number;
    head: number;
    depth: number;
    proportion: number;
    bodyType: number;
  };
  playerAvatarType: string;
  bodyColors: {
    headColorId: number;
    torsoColorId: number;
    rightArmColorId: number;
    leftArmColorId: number;
    rightLegColorId: number;
    leftLegColorId: number;
  };
  assets: Array<AccoutrementAsset>;
};

export type TScales = {
  height: number;
  width: number;
  head: number;
  depth: number;
  proportion: number;
  bodyType: number;
};
export type TColors = {
  headColor: string;
  torsoColor: string;
  rightArmColor: string;
  leftArmColor: string;
  rightLegColor: string;
  leftLegColor: string;
};
export type TAvatarResultV2 = {
  scales: TScales;
  playerAvatarType: string;
  bodyColors: TColors;
  assets: Array<AccoutrementAsset>;
};

export type TAvatarRules = {
  bodyColorsPalette: Array<TColor>;
};
export type TColor = {
  brickColorId: number;
  hexColor: string;
};
export type TAvatarRenderAsset = {
  id: number;
  meta: TMeta;
};
export type TMeta = {
  order: number;
  version: number;
};
export type TBackgroundRequestModel = {
  id: number;
};
export type TAssetDetailsResult = {
  data: Array<TAssetDetailsEntry>;
};

export type TAssetDetailsEntry = {
  id: number;
  name: string;
  itemRestrictions: Array<string>;
  itemType: string;
  itemStatus: Array<string>;
  assetType: number;
};

export type TBundleDetailsResult = {
  data: Array<TBundleDetailsEntry>;
};

export type TBundleDetailsEntry = {
  bundleType: string;
  itemRestrictions: Array<string>;
  items: Array<TBundleItem>;
};

export type TBundleItem = {
  id: number;
  type: string;
};

export type T3DAssetThumbnailResult = {
  data: T3DAssetThumbnailEntry;
};

export type T3DAssetThumbnailEntry = {
  targetId: number;
  status: string;
  imageUrl: string;
};

type TAvatarDefinitionV4 = {
  avatarModel?: {
    scales: TScales;
    playerAvatarType: number | string;
    bodyColors?: {
      headColor: string;
      torsoColor: string;
      rightArmColor: string;
      leftArmColor: string;
      rightLegColor: string;
      leftLegColor: string;
    };
    assets: Array<AccoutrementAsset>;
  };
};

// V4 returns `playerAvatarType` as 1 (R6) or 3 (R15). Try-on still consumes the "R6"/"R15" string.
const mapPlayerAvatarType = (value: number | string): string => {
  if (typeof value === "string") {
    return value;
  }
  return value === 1 ? "R6" : "R15";
};

const mapAvatarDefinitionV4 = (definition: TAvatarDefinitionV4): TAvatarResultV2 => {
  const model = definition.avatarModel;
  if (!model) {
    throw new Error("GET /v4/avatar did not include avatarModel");
  }
  const colors = model.bodyColors;
  if (!colors) {
    throw new Error("GET /v4/avatar did not include avatarModel.bodyColors");
  }
  return {
    scales: model.scales,
    playerAvatarType: mapPlayerAvatarType(model.playerAvatarType),
    bodyColors: {
      headColor: colors.headColor,
      torsoColor: colors.torsoColor,
      rightArmColor: colors.rightArmColor,
      leftArmColor: colors.leftArmColor,
      rightLegColor: colors.rightLegColor,
      leftLegColor: colors.leftLegColor,
    },
    assets: model.assets ?? [],
  };
};

export const ItemDetailsThumbnailService = {
  getAvatar(): AxiosPromise<TAvatarResultV2> {
    return get<TAvatarDefinitionV4>(urlConfigs.getAvatar).then(response => ({
      ...response,
      data: mapAvatarDefinitionV4(response.data),
    }));
  },
  getAvatarRules(): AxiosPromise<TAvatarRules> {
    return get(urlConfigs.avatarRules);
  },
  getColorHex(colorId: number, bodyColors: Array<TColor>): string {
    let hexColor = thumbnailConstants.defaultBodyColor;
    bodyColors.forEach((color: TColor) => {
      if (color.brickColorId === colorId) {
        hexColor = color.hexColor;
      }
    });
    return hexColor;
  },
  postAvatarRender(
    assets: Array<TAvatarRenderAsset>,
    avatarData: TAvatarResultV2,
    renderType: number,
    thumbnailId: number,
    backgroundId?: number,
  ): AxiosPromise<unknown> {
    const requestBody: {
      thumbnailConfig: { thumbnailId: number; thumbnailType: string; size: string };
      avatarDefinition: {
        assets: Array<TAvatarRenderAsset>;
        bodyColors: {
          headColor: string;
          leftArmColor: string;
          leftLegColor: string;
          rightArmColor: string;
          rightLegColor: string;
          torsoColor: string;
        };
        scales: TScales;
        playerAvatarType: { playerAvatarType: string };
        backgroundRequestModel?: TBackgroundRequestModel;
      };
    } = {
      thumbnailConfig: {
        thumbnailId,
        thumbnailType: `${renderType}d`,
        size: thumbnailConstants.size,
      },
      avatarDefinition: {
        assets,
        bodyColors: avatarData.bodyColors,
        scales: avatarData.scales,
        playerAvatarType: {
          playerAvatarType: avatarData.playerAvatarType,
        },
      },
    };
    if (backgroundId !== undefined) {
      requestBody.avatarDefinition.backgroundRequestModel = { id: backgroundId };
    }
    return post(urlConfigs.avatarRender, requestBody);
  },
  // This should be changed in the future, but the custom thumbnail endpoint UI wants <Thumbnail> for 2d and <unknown> for 3d
  postAvatarRender2D(
    assets: Array<TAvatarRenderAsset>,
    avatarData: TAvatarResultV2,
    renderType: number,
    thumbnailId: number,
    backgroundId?: number,
  ): AxiosPromise<Thumbnail> {
    const requestBody: {
      thumbnailConfig: { thumbnailId: number; thumbnailType: string; size: string };
      avatarDefinition: {
        assets: Array<TAvatarRenderAsset>;
        bodyColors: {
          headColor: string;
          leftArmColor: string;
          leftLegColor: string;
          rightArmColor: string;
          rightLegColor: string;
          torsoColor: string;
        };
        scales: TScales;
        playerAvatarType: { playerAvatarType: string };
        backgroundRequestModel?: TBackgroundRequestModel;
      };
    } = {
      thumbnailConfig: {
        thumbnailId,
        thumbnailType: renderType === 4 ? "2dWebp" : `${renderType}d`,
        size: thumbnailConstants.size,
      },
      avatarDefinition: {
        assets,
        bodyColors: avatarData.bodyColors,
        scales: avatarData.scales,
        playerAvatarType: {
          playerAvatarType: avatarData.playerAvatarType,
        },
      },
    };
    if (backgroundId !== undefined) {
      requestBody.avatarDefinition.backgroundRequestModel = { id: backgroundId };
    }
    return post(urlConfigs.avatarRender, requestBody);
  },
  convertAssetToAvatarRenderAsset(asset: AccoutrementAsset): TAvatarRenderAsset {
    let meta = {} as TMeta;
    if (isLayeredClothing(asset.assetType.id)) {
      meta = {
        ...asset.meta,
        order:
          asset.meta?.order !== undefined
            ? asset.meta.order
            : getLayeredClothingAssetOrder(asset.assetType.id),
        version: 1,
      } as TMeta;
      return {
        id: asset.id,
        meta: asset.meta ?? meta,
      } as TAvatarRenderAsset;
    }
    return {
      id: asset.id,
      meta: asset.meta,
    } as TAvatarRenderAsset;
  },
  postAssetDetails(targetId: number): AxiosPromise<TAssetDetailsResult> {
    const requestBody = {
      items: [
        {
          itemType: "Asset",
          id: targetId,
        },
      ],
    };
    return post(urlConfigs.assetItemDetails, requestBody);
  },
  postAssetDetailsArray(targetIds: Array<number>): AxiosPromise<TAssetDetailsResult> {
    const items = new Array<unknown>();
    targetIds.map(item =>
      items.push({
        itemType: "Asset",
        id: item,
      }),
    );
    const requestBody = {
      items,
    };
    return post(urlConfigs.assetItemDetails, requestBody);
  },
  convertAssetDetailsToAsset(assetDetail: TTryOnAsset): AccoutrementAsset {
    return {
      id: assetDetail.id,
      assetType: getAssetTypeById(assetDetail.assetType),
      meta: assetDetail.meta !== undefined ? assetDetail.meta : undefined,
    } as AccoutrementAsset;
  },
  getBundleDetails(targetId: number): AxiosPromise<Array<TBundleDetailsEntry>> {
    const requestBody = {
      bundleIds: [targetId],
    };
    return get(urlConfigs.bundleItemDetails, requestBody);
  },
  get3DAssetThumbnail(targetId: number | string): AxiosPromise<unknown> {
    const requestBody = {
      assetId: targetId,
    };
    return get(urlConfigs.asset3DThumbnail, requestBody);
  },
  get2DAssetThumbnail(targetId: number | string): AxiosPromise<Thumbnail> {
    const requestBody = {
      assetIds: [targetId],
      size: thumbnailConstants.size,
      format: thumbnailConstants.format,
    };
    return get(urlConfigs.asset2DThumbnail, requestBody);
  },
  get3DAnimatedAssetThumbnail(targetId: number | string): AxiosPromise<unknown> {
    const requestBody = {
      assetId: targetId,
    };

    return get(urlConfigs.animation3DThumbnail, requestBody);
  },
  get3DOutfitThumbnail(targetId: number | string): AxiosPromise<unknown> {
    const requestBody = {
      outfitId: targetId,
    };

    return get(urlConfigs.outfits3DThumbnail, requestBody);
  },
  get2DBundleThumbnail(targetId: number | string): AxiosPromise<Thumbnail> {
    const requestBody = {
      bundleIds: [targetId],
      size: thumbnailConstants.size,
      format: thumbnailConstants.format,
      isCircular: false,
    };
    return get(urlConfigs.asset2DThumbnail, requestBody);
  },
  getBatch(targetId: number | string, type: string): AxiosPromise<unknown> {
    const requestBody = [
      {
        targetId,
        type,
        size: "420x420",
        format: "obj",
      },
    ];

    return post(urlConfigs.batchThumbnail, requestBody).then(response => {
      const modifiedResponse = { ...response };
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-assignment
      const [firstElement] = (response.data as any)?.data || [];
      modifiedResponse.data = firstElement;
      return modifiedResponse;
    });
  },
};

export default ItemDetailsThumbnailService;
