/**
 * Contract configuration for CredentialVault
 * 
 * Default: Hardhat local network (chain ID 31337)
 */

export const CONTRACT_ADDRESS = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS ||
    "";

export const EXPECTED_CHAIN_ID = process.env.NEXT_PUBLIC_CHAIN_ID
    ? Number(process.env.NEXT_PUBLIC_CHAIN_ID)
    : 31337;

export const NETWORK_NAME = process.env.NEXT_PUBLIC_NETWORK_NAME || "Hardhat Local";
