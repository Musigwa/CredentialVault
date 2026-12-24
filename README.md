# CredentialVault

CredentialVault is a one-page practice registry dApp built with Next.js, Ethers, Hardhat, Solidity, and MetaMask. It allows a wallet to issue credential records, verify credentials by ID and file hash, and view the latest issuance and verification events.

## Features

- MetaMask wallet connection
- Account and network display
- Hardhat and Sepolia network support
- Credential issuance
- Optional file hashing with SHA-256
- Credential verification by ID and file hash
- Issuance and verification event history
- Pending, success, and error states
- Paper-light and dark liquid-glass themes

## Live Deployment

- Live app: https://credential-vault-ashen.vercel.app
- GitHub repository: https://github.com/Musigwa/CredentialVault
- Sepolia contract: `0x315D2994677D83e670B63C48E19E4EEfcED23761`
- Sepolia chain ID: `11155111`

## Technology

- Next.js
- React
- TypeScript
- Tailwind CSS
- Ethers.js
- Hardhat
- Solidity
- MetaMask

## Local setup

Install dependencies:

```bash
pnpm install
```

Start the local blockchain:

```bash
pnpm exec hardhat node
```

In a second terminal, deploy the contract:

```bash
pnpm exec hardhat run scripts/deploy.ts --network localhost
```

Create `.env.local`:

```env
NEXT_PUBLIC_CONTRACT_ADDRESS=0xYOUR_DEPLOYED_CONTRACT_ADDRESS
NEXT_PUBLIC_CHAIN_ID=31337
NEXT_PUBLIC_NETWORK_NAME=Hardhat Local
```

Start the web app:

```bash
pnpm dev
```

Open `http://localhost:3000`.

## Sepolia setup

Configure the Sepolia credentials in Hardhat's encrypted keystore:

```bash
pnpm exec hardhat keystore set SEPOLIA_RPC_URL
pnpm exec hardhat keystore set SEPOLIA_PRIVATE_KEY
```

Deploy:

```bash
pnpm exec hardhat run scripts/deploy.ts --network sepolia
```

Set the deployed contract address and Sepolia chain ID in Vercel or `.env.local`:

```env
NEXT_PUBLIC_CONTRACT_ADDRESS=0xDEPLOYED_CONTRACT_ADDRESS
NEXT_PUBLIC_CHAIN_ID=11155111
NEXT_PUBLIC_NETWORK_NAME=Sepolia
```

## Testing

Run frontend checks:

```bash
pnpm lint
pnpm build
```

Compile the contract:

```bash
pnpm exec hardhat compile
```

Run the contract test suite:

```bash
pnpm exec hardhat test
```

Run the same checks through package scripts:

```bash
pnpm test
pnpm test:web
pnpm test:contracts
```

Husky runs frontend lint/build checks and contract coverage tests before commits.
Before pushes, Husky runs the Next.js production build.

Run contract tests with coverage:

```bash
pnpm exec hardhat test --coverage
```

The current contract test suite has 7 passing tests and 100% line and statement coverage.

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE).
