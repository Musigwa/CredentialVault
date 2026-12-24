import { network } from "hardhat";
import { expect } from "chai";
import { ethers } from "ethers";

describe("CredentialVault", function () {
  async function deployFixture() {
    const { ethers: ethersConnection } = await network.create();
    const [issuer, verifier] = await ethersConnection.getSigners();
    const CredentialVault = await ethersConnection.getContractFactory("CredentialVault");
    const credentialVault = await CredentialVault.deploy();
    await credentialVault.waitForDeployment();

    return { credentialVault, issuer, verifier };
  }

  it("starts with no credentials", async function () {
    const { credentialVault } = await deployFixture();

    expect(await credentialVault.credentialCount()).to.equal(BigInt(0));
    expect(await credentialVault.nextCredentialId()).to.equal(BigInt(1));
  });

  it("issues a credential and stores its file hash", async function () {
    const { credentialVault, issuer } = await deployFixture();
    const fileHash = ethers.keccak256(ethers.toUtf8Bytes("certificate"));

    await expect(
      credentialVault.issueCredential("Musigwa's Certificate", "certificate", fileHash),
    )
      .to.emit(credentialVault, "CredentialIssued")
      .withArgs(BigInt(1), "Musigwa's Certificate", "certificate", issuer.address);

    const credential = await credentialVault.credentials(BigInt(1));
    expect(credential.name).to.equal("Musigwa's Certificate");
    expect(credential.credentialType).to.equal("certificate");
    expect(credential.issuer).to.equal(issuer.address);
    expect(credential.fileHash).to.equal(fileHash);
    expect(credential.exists).to.equal(true);
    expect(await credentialVault.credentialCount()).to.equal(BigInt(1));
  });

  it("rejects issuance with an empty name", async function () {
    const { credentialVault } = await deployFixture();
    const fileHash = ethers.ZeroHash;

    await expect(
      credentialVault.issueCredential("", "certificate", fileHash),
    ).to.be.revertedWith("Credential name is required");
  });

  it("verifies a credential with a matching file hash", async function () {
    const { credentialVault, verifier } = await deployFixture();
    const fileHash = ethers.keccak256(ethers.toUtf8Bytes("certificate"));

    await credentialVault.issueCredential("Certificate", "certificate", fileHash);
    await expect(credentialVault.connect(verifier).verifyCredential(BigInt(1), fileHash))
      .to.emit(credentialVault, "CredentialVerified")
      .withArgs(BigInt(1), verifier.address, true);

    const verification = await credentialVault.verifications(BigInt(1));
    expect(verification.verifier).to.equal(verifier.address);
    expect(verification.isValid).to.equal(true);
  });

  it("rejects verification of a missing credential", async function () {
    const { credentialVault } = await deployFixture();

    await expect(
      credentialVault.verifyCredential(BigInt(1), ethers.ZeroHash),
    ).to.be.revertedWith("Credential does not exist");
  });

  it("marks verification invalid for a different file hash", async function () {
    const { credentialVault, issuer } = await deployFixture();
    const storedHash = ethers.keccak256(ethers.toUtf8Bytes("certificate"));
    const differentHash = ethers.keccak256(ethers.toUtf8Bytes("different"));

    await credentialVault.issueCredential("Certificate", "certificate", storedHash);
    await expect(credentialVault.verifyCredential(BigInt(1), differentHash))
      .to.emit(credentialVault, "CredentialVerified")
      .withArgs(BigInt(1), issuer.address, false);

    const verification = await credentialVault.verifications(BigInt(1));
    expect(verification.isValid).to.equal(false);
  });

  it("returns credentialCount from the view helper", async function () {
    const { credentialVault } = await deployFixture();

    await credentialVault.issueCredential(
      "Certificate",
      "certificate",
      ethers.ZeroHash,
    );

    expect(await credentialVault.credentialCountView()).to.equal(BigInt(1));
  });
});
