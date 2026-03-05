// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title FileOwnership
 * @author BlockAuth
 * @notice Immutable file hash registration system for BlockAuth
 * @dev Only backend wallet can register files
 */
contract FileOwnership {

    /*//////////////////////////////////////////////////////////////
                                ERRORS
    //////////////////////////////////////////////////////////////*/

    error FileAlreadyRegistered();
    error NotAuthorized();

    /*//////////////////////////////////////////////////////////////
                                STRUCT
    //////////////////////////////////////////////////////////////*/

    struct FileRecord {
        address owner;
        uint256 timestamp;
    }

    /*//////////////////////////////////////////////////////////////
                                STORAGE
    //////////////////////////////////////////////////////////////*/

    mapping(bytes32 => FileRecord) private files;
    
    // Backend wallet address that can register files
    address private immutable backendWallet;

    /*//////////////////////////////////////////////////////////////
                                EVENTS
    //////////////////////////////////////////////////////////////*/

    event FileRegistered(
        bytes32 indexed fileHash,
        address indexed owner,
        uint256 timestamp
    );

    /*//////////////////////////////////////////////////////////////
                            CONSTRUCTOR
    //////////////////////////////////////////////////////////////*/

    /**
     * @notice Sets the backend wallet address during deployment
     * @param _backendWallet Address of the backend server wallet
     */
    constructor(address _backendWallet) {
        require(_backendWallet != address(0), "Invalid backend wallet");
        backendWallet = _backendWallet;
    }

    /*//////////////////////////////////////////////////////////////
                            MODIFIERS
    //////////////////////////////////////////////////////////////*/

    modifier onlyBackend() {
        if (msg.sender != backendWallet) {
            revert NotAuthorized();
        }
        _;
    }

    /*//////////////////////////////////////////////////////////////
                            CORE FUNCTIONS
    //////////////////////////////////////////////////////////////*/

    /**
     * @notice Registers a file hash with the user's wallet address
     * @dev Can ONLY be called by the backend wallet
     * @param fileHash SHA-256 hash of the file (bytes32)
     * @param owner User's wallet address
     */
    function registerFile(bytes32 fileHash, address owner) external onlyBackend {
        if (files[fileHash].owner != address(0)) {
            revert FileAlreadyRegistered();
        }

        files[fileHash] = FileRecord({
            owner: owner,
            timestamp: block.timestamp
        });

        emit FileRegistered(fileHash, owner, block.timestamp);
    }

    /*//////////////////////////////////////////////////////////////
                            VIEW FUNCTIONS
    //////////////////////////////////////////////////////////////*/

    /**
     * @notice Verifies if a file hash is registered
     * @param fileHash SHA-256 hash of the file to verify
     * @return isRegistered True if file is registered
     * @return owner Registered owner's address
     * @return timestamp Registration timestamp
     */
    function verifyFile(bytes32 fileHash)
        external
        view
        returns (
            bool isRegistered,
            address owner,
            uint256 timestamp
        )
    {
        FileRecord storage record = files[fileHash];

        if (record.owner == address(0)) {
            return (false, address(0), 0);
        }

        return (true, record.owner, record.timestamp);
    }

    /*//////////////////////////////////////////////////////////////
                            UTILITY FUNCTIONS
    //////////////////////////////////////////////////////////////*/

    /**
     * @notice Gets the backend wallet address
     * @return Address of the backend wallet
     */
    function getBackendWallet() external view returns (address) {
        return backendWallet;
    }
}