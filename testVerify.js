// testVerify.js
const { ethers } = require("ethers");

// Contract details
const CONTRACT_ADDRESS = "0x407B153F70ea0F631383cB6D39aB140f7FCBA0F4";
const FILE_HASH = "0x8fc934ec48110b186bc67ec844c506a02b2396579237476e951678ac1e5f0640";

// ABI - only need the verifyFile function
const ABI = [
  "function verifyFile(bytes32 fileHash) view returns (bool isRegistered, address owner, uint256 timestamp)"
];

async function verifyFile() {
  try {
    // Connect to Sepolia
    const provider = new ethers.JsonRpcProvider("https://rpc.sepolia.org");
    
    // Create contract instance
    const contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, provider);
    
    console.log("🔍 Verifying file hash:", FILE_HASH);
    console.log("📡 Checking blockchain...\n");
    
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
    
  } catch (error) {
    console.error("❌ Error:", error.message);
  }
}

// Run the function
verifyFile();