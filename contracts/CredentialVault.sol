// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.39;

contract CredentialVault {
    struct Credential {
        string name;
        string credentialType;
        address issuer;
        uint256 timestamp;
        bytes32 fileHash;
        bool exists;
    }

    struct Verification {
        address verifier;
        bool isValid;
        uint256 timestamp;
    }

    uint256 public nextCredentialId = 1;
    uint256 public credentialCount;

    mapping(uint256 => Credential) public credentials;
    mapping(uint256 => Verification) public verifications;

    event CredentialIssued(
        uint256 indexed id,
        string name,
        string credentialType,
        address issuer
    );

    event CredentialVerified(
        uint256 indexed id,
        address verifier,
        bool isValid
    );

    function issueCredential(
        string calldata name,
        string calldata credentialType,
        bytes32 fileHash
    ) external {
        require(bytes(name).length > 0, "Credential name is required");

        uint256 id = nextCredentialId;
        credentials[id] = Credential({
            name: name,
            credentialType: credentialType,
            issuer: msg.sender,
            timestamp: block.timestamp,
            fileHash: fileHash,
            exists: true
        });

        nextCredentialId++;
        credentialCount++;

        emit CredentialIssued(id, name, credentialType, msg.sender);
    }

    function verifyCredential(uint256 id, bytes32 fileHash) external {
        require(credentials[id].exists, "Credential does not exist");

        bool isValid = credentials[id].fileHash == fileHash;
        verifications[id] = Verification({
            verifier: msg.sender,
            isValid: isValid,
            timestamp: block.timestamp
        });

        emit CredentialVerified(id, msg.sender, isValid);
    }

    function credentialCountView() external view returns (uint256) {
        return credentialCount;
    }
}
