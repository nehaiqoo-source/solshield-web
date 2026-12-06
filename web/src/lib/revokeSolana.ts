import { Connection, PublicKey, Transaction, TransactionInstruction } from '@solana/web3.js'

const MAINNET_RPC = 'https://api.mainnet-beta.solana.com'

export interface DelegateApproval {
  tokenAccount: string
  mint: string
  delegate: string
  programId: string
  delegatedUiAmount: number
  delegatedUiString: string
  balanceUiAmount: number
  priceUsd: number | null
  atRiskUsd: number | null
}

/**
 * Builds and sends a genuine Solana SPL Token / Token-2022 `Revoke` instruction (instruction index 5).
 * Accounts: [0] tokenAccount (writable), [1] owner (signer)
 */
export async function revokeTokenDelegate(approval: DelegateApproval, ownerAddress: string): Promise<string> {
  const provider = window.solana as
    | {
        connect: () => Promise<{ publicKey: { toString: () => string } }>
        signAndSendTransaction?: (tx: Transaction) => Promise<{ signature: string } | string>
      }
    | undefined

  if (!provider?.signAndSendTransaction) {
    throw new Error('Connect Phantom or Solflare in your browser to sign the onchain revoke transaction.')
  }

  const connection = new Connection(MAINNET_RPC, 'confirmed')
  const ownerPubkey = new PublicKey(ownerAddress)
  const tokenAccountPubkey = new PublicKey(approval.tokenAccount)
  const programPubkey = new PublicKey(approval.programId)

  // SPL Token & Token-2022 Revoke instruction layout is a single byte: 5
  const revokeIx = new TransactionInstruction({
    programId: programPubkey,
    keys: [
      { pubkey: tokenAccountPubkey, isSigner: false, isWritable: true },
      { pubkey: ownerPubkey, isSigner: true, isWritable: false },
    ],
    data: new Uint8Array([5]) as never,
  })

  const { blockhash } = await connection.getLatestBlockhash('confirmed')
  const tx = new Transaction({
    feePayer: ownerPubkey,
    recentBlockhash: blockhash,
  }).add(revokeIx)

  const result = await provider.signAndSendTransaction(tx)
  return typeof result === 'string' ? result : result.signature
}
