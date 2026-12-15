import React, { createContext, useContext, useEffect, useState } from 'react';
import type { Dispatch, ReactNode, SetStateAction } from 'react';
import { getEconomyMetadata } from '../services/transactionsDataService';
import type { EconomyMetadata } from '../ts';

export type EconomyMetadataStatus = 'initializing' | 'loading' | 'success' | 'error';

export interface EconomyMetadataContextValue {
  metadata: EconomyMetadata | null;
  setMetadata: Dispatch<SetStateAction<EconomyMetadata | null>>;
  status: EconomyMetadataStatus;
  error: unknown;
}

const EconomyMetadataContext = createContext<EconomyMetadataContextValue | null>(null);

export const EconomyMetadataProvider = ({ children }: { children: ReactNode }) => {
  const [metadata, setMetadata] = useState<EconomyMetadata | null>(null);
  const [status, setStatus] = useState<EconomyMetadataStatus>('initializing');
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    if (status === 'initializing') {
      setStatus('loading');
      getEconomyMetadata()
        .then(economyMetadata => {
          setMetadata(economyMetadata);
          setStatus('success');
        })
        .catch((err: unknown) => {
          setError(err);
          setStatus('error');
        });
    }
  }, [status]);

  return (
    <EconomyMetadataContext.Provider value={{ metadata, setMetadata, status, error }}>
      {children}
    </EconomyMetadataContext.Provider>
  );
};

export const useEconomyMetadata = (): EconomyMetadataContextValue => {
  const { metadata, setMetadata, status, error } = useContext(EconomyMetadataContext)!;
  return { metadata, setMetadata, status, error };
};
