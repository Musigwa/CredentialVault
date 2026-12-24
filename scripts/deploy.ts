import { network } from "hardhat";

const { ethers } = await network.create({
  network: "localhost",
  chainType: "l1",
});

const CredentialVault = await ethers.getContractFactory("CredentialVault");
const credentialVault = await CredentialVault.deploy();
await credentialVault.waitForDeployment();

console.log("CredentialVault deployed to:", await credentialVault.getAddress());
