/**
 * CredentialVault contract ABI
 * Generated from Solidity contract
 */

export const CREDENTIAL_VAULT_ABI = [
    {
        "inputs": [
            { "internalType": "string", "name": "_name", "type": "string" },
            { "internalType": "string", "name": "_type", "type": "string" },
            { "internalType": "bytes32", "name": "_fileHash", "type": "bytes32" }
        ],
        "name": "issueCredential",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "inputs": [
            { "internalType": "uint256", "name": "_id", "type": "uint256" },
            { "internalType": "bytes32", "name": "_fileHash", "type": "bytes32" }
        ],
        "name": "verifyCredential",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "inputs": [{ "internalType": "uint256", "name": "", "type": "uint256" }],
        "name": "credentials",
        "outputs": [
            { "internalType": "string", "name": "name", "type": "string" },
            { "internalType": "string", "name": "credentialType", "type": "string" },
            { "internalType": "address", "name": "issuer", "type": "address" },
            { "internalType": "uint256", "name": "timestamp", "type": "uint256" },
            { "internalType": "bytes32", "name": "fileHash", "type": "bytes32" },
            { "internalType": "bool", "name": "exists", "type": "bool" }
        ],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [{ "internalType": "uint256", "name": "", "type": "uint256" }],
        "name": "verifications",
        "outputs": [
            { "internalType": "address", "name": "verifier", "type": "address" },
            { "internalType": "bool", "name": "isValid", "type": "bool" },
            { "internalType": "uint256", "name": "timestamp", "type": "uint256" }
        ],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "anonymous": false,
        "inputs": [
            { "indexed": true, "internalType": "uint256", "name": "id", "type": "uint256" },
            { "indexed": false, "internalType": "string", "name": "name", "type": "string" },
            { "indexed": false, "internalType": "string", "name": "credentialType", "type": "string" },
            { "indexed": false, "internalType": "address", "name": "issuer", "type": "address" }
        ],
        "name": "CredentialIssued",
        "type": "event"
    },
    {
        "anonymous": false,
        "inputs": [
            { "indexed": true, "internalType": "uint256", "name": "id", "type": "uint256" },
            { "indexed": false, "internalType": "address", "name": "verifier", "type": "address" },
            { "indexed": false, "internalType": "bool", "name": "isValid", "type": "bool" }
        ],
        "name": "CredentialVerified",
        "type": "event"
    },
    {
        "inputs": [],
        "name": "nextCredentialId",
        "outputs": [{ "internalType": "uint256", "name": "", "type": "uint256" }],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [],
        "name": "credentialCount",
        "outputs": [{ "internalType": "uint256", "name": "", "type": "uint256" }],
        "stateMutability": "view",
        "type": "function"
    }
] as const;
