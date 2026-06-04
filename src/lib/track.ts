import { TonClient, Address, Cell, beginCell, storeMessage } from "@ton/ton";
import { TONCENTER_ENDPOINT } from "../config/env";

// Utility function to retry an async operation
const retry = async (fn: () => Promise<string>, { retries = 30, delay = 1500 }): Promise<string> => {
  try {
    return await fn();
  } catch (error) {
    if (retries === 0) throw error;
    await new Promise((resolve) => setTimeout(resolve, delay));
    return retry(fn, { retries: retries - 1, delay });
  }
};

// Retrieve the transaction hash on-chain by comparing the External In Message hashes
export const getTxByBOC = async (exBoc: string, walletAddress: string): Promise<string> => {
  if (!exBoc || !walletAddress) {
    throw new Error('Missing required parameters for transaction tracking');
  }

  const client = new TonClient({
    endpoint: TONCENTER_ENDPOINT,
  });

  const myAddress = Address.parse(walletAddress);

  return retry(async () => {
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

        const extHash = Cell.fromBase64(exBoc).hash().toString('hex');
        const inHash = beginCell().store(storeMessage(inMsg)).endCell().hash().toString('hex');

        if (extHash === inHash) {
          return tx.hash().toString('hex');
        }
      }
    }
    throw new Error('Transaction not found yet');
  }, { retries: 30, delay: 1500 });
};
