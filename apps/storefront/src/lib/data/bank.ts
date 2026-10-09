"use server"

import { sdk } from "@lib/config"
import { getAuthHeaders } from "./cookies"

export type BankAccount = {
  id: string
  alias: string
  cbu: string
  titular: string
  banco?: string | null
  cuit?: string | null
  whatsapp?: string | null
  is_active: boolean
}

export const getBankAccounts = async (): Promise<BankAccount[]> => {
  const headers = {
    ...(await getAuthHeaders()),
  }
  try {
    const { bank_accounts } = await sdk.client.fetch<{ bank_accounts: BankAccount[] }>(
      "/store/bank-accounts",
      {
        method: "GET",
        headers,
        cache: "no-store",
      }
    )
    return bank_accounts || []
  } catch {
    return []
  }
}
