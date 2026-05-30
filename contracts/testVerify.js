// testVerify.js
const { ethers } = require("ethers");

// Contract details
const CONTRACT_ADDRESS = "0x407B153F70ea0F631383cB6D39aB140f7FCBA0F4";
const FILE_HASH = "0x8fc934ec48110b186bc67ec844c506a02b2396579237476e951678ac1e5f0640";

// ABI - only need the verifyFile function
const ABI = [
  "function verifyFile(bytes32 fileHash) view returns (bool isRegistered, address owner, uint256 timestamp)"
];

// Multiple RPC URLs (one will work)
const RPC_URLS = [
  "https://ethereum-sepolia.publicnode.com",
  "https://sepolia.gateway.tenderly.co",
  "https://rpc2.sepolia.org",
  "https://sepolia.infura.io/v3/9aa3d95b3bc440fa88ea12eaa4456161",
  "https://rpc.sepolia.era.zheko.xyz"
];

async function verifyFile() {
  console.log("🔍 Verifying file hash:", FILE_HASH);
  console.log("📡 Checking blockchain...\n");
  
  for (let i = 0; i < RPC_URLS.length; i++) {
    try {
      console.log(`Trying RPC ${i + 1}/${RPC_URLS.length}...`);
      
      // Connect to Sepolia
      const provider = new ethers.JsonRpcProvider(RPC_URLS[i]);
      
      // Test connection
      await provider.getBlockNumber();
      
      // Create contract instance
      const contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, provider);
      
      // Call the contract
      const [isRegistered, owner, timestamp] = await contract.verifyFile(FILE_HASH);
      
      // Display results
      console.log("=" .repeat(50));
      if (isRegistered) {
        console.log("✅ FILE IS REGISTERED ON BLOCKCHAIN!");
        console.log("=" .repeat(50));
        console.log("📄 File Hash:", FILE_HASH);
        console.log("👤 Owner:", owner);
        console.log("📅 Registered:", new Date(Number(timestamp) * 1000).toLocaleString());
        console.log("⏱️  Timestamp:", timestamp.toString());
      } else {
        console.log("❌ FILE NOT FOUND ON BLOCKCHAIN");
        console.log("=" .repeat(50));
        console.log("This file hash has not been registered.");
      }
      console.log("=" .repeat(50));
      console.log(`✅ Used RPC: ${RPC_URLS[i]}`);
      return; // Exit on success
      
    } catch (error) {
      console.log(`❌ RPC ${i + 1} failed: ${error.message.substring(0, 50)}...`);
    }
  }
  
  console.log("\n❌ All RPCs failed. Please check your internet connection.");
}

// Run the function
verifyFile();