import { TonClient, Address, Cell, beginCell, storeMessage, loadMessage } from "@ton/ton";
import type { Message } from "@ton/ton";
import { TONCENTER_ENDPOINT, TONCENTER_API_KEY } from "../config/env";

const isRateLimitOrNetworkError = (error: any): boolean => {
  if (!error) return false;
  const message = String(error.message || error).toLowerCase();
  return (
    message.includes('429') ||
    message.includes('rate limit') ||
    message.includes('too many requests') ||
    message.includes('fetch') ||
    message.includes('network') ||
    message.includes('timeout') ||
    message.includes('failed to fetch')
  );
};

// Utility function to retry an async operation with backoff and rate limit handling
const retry = async (
  fn: () => Promise<string>,
  { retries = 150, rateLimitRetries = 15, delay = 2000, maxDelay = 10000 }
): Promise<string> => {
  try {
    return await fn();
  } catch (error: any) {
    const isRateLimit = isRateLimitOrNetworkError(error);

    if (isRateLimit) {
      if (rateLimitRetries === 0) {
        throw new Error(`Rate limit/network errors exceeded: ${error.message || error}`);
      }
      const nextDelay = Math.min(delay * 2, maxDelay);
      console.warn(`[StableSaver] Rate limit or network error detected. Backing off for ${nextDelay}ms. (${rateLimitRetries} rate-limit retries remaining). Error:`, error.message || error);
      await new Promise((resolve) => setTimeout(resolve, nextDelay));
      return retry(fn, { retries, rateLimitRetries: rateLimitRetries - 1, delay: nextDelay, maxDelay });
    } else {
      if (retries === 0) {
        throw error; // This will be the "Transaction not found yet" error
      }
      console.log(`[StableSaver] Transaction not indexed yet. Retrying in ${delay}ms. (${retries} attempts remaining)`);
      await new Promise((resolve) => setTimeout(resolve, delay));
      return retry(fn, { retries: retries - 1, rateLimitRetries, delay, maxDelay });
    }
  }
};

// Calculate normalized external-in message hash according to standard TEP specifications
const getNormalizedHash = (message: Message): string => {
  if (message.info.type !== 'external-in') {
    return beginCell().store(storeMessage(message)).endCell().hash().toString('hex');
  }

  // Clear mutable block-inclusion fields for stable on-chain matching
  const info = { 
    ...message.info, 
    src: undefined,    // Clear source address (it's null/undefined for external-in)
    importFee: 0n      // Reset import fee to 0
  };

  const normalizedMessage = { 
    ...message, 
    init: null,        // Reset StateInit as standard
    info: info 
  };

  return beginCell()
    .store(storeMessage(normalizedMessage))
    .endCell()
    .hash()
    .toString('hex');
};

// Store active promises keyed by BOC to prevent duplicate parallel requests
const trackingPromises = new Map<string, Promise<string>>();

// Retrieve the transaction hash on-chain by comparing the External In Message hashes
export const getTxByBOC = (exBoc: string, walletAddress: string): Promise<string> => {
  if (!exBoc || !walletAddress) {
    return Promise.reject(new Error('Missing required parameters for transaction tracking'));
  }

  // Check if there is already an active promise tracking this BOC
  const existingPromise = trackingPromises.get(exBoc);
  if (existingPromise) {
    console.log(`[StableSaver] Reusing active hash tracking promise for BOC prefix: ${exBoc.substring(0, 10)}...`);
    return existingPromise;
  }

  const client = new TonClient({
    endpoint: TONCENTER_ENDPOINT,
    apiKey: TONCENTER_API_KEY,
  });

  const myAddress = Address.parse(walletAddress);

  // Compute normalized hash of the signed message returned by TonConnect
  const parsedExt = loadMessage(Cell.fromBase64(exBoc).beginParse());
  const extHash = getNormalizedHash(parsedExt);

  const promise = retry(async () => {
    const transactions = await client.getTransactions(myAddress, {
      limit: 10,
    });

    for (const tx of transactions) {
      const inMsg = tx.inMessage;
      if (inMsg?.info.type === 'external-in') {
        const inBOC = inMsg?.body;
        if (typeof inBOC === 'undefined') {
          continue;
        }

        // Compare normalized message hashes
        const inHash = getNormalizedHash(inMsg);

        if (extHash === inHash) {
          return tx.hash().toString('hex');
        }
      }
    }
    throw new Error('Transaction not found yet');
  }, { retries: 150, delay: 2000 })
  .finally(() => {
    trackingPromises.delete(exBoc);
  });

  trackingPromises.set(exBoc, promise);
  return promise;
};
