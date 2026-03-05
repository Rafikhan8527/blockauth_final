// contracts/deploy.js - SIMPLE VERSION
require("dotenv").config();
const { ethers } = require("hardhat");

async function main() {
  console.log("🚀 Deploying FileOwnership contract to Sepolia...");
  
  // Get deployer
  const [deployer] = await ethers.getSigners();
  console.log("Deploying with account:", deployer.address);
  
  // Use deployer address as backend wallet (or from env if set)
  const backendWallet = process.env.BACKEND_WALLET || deployer.address;
  console.log("Backend wallet set to:", backendWallet);

  // Deploy contract
  const FileOwnership = await ethers.getContractFactory("FileOwnership");
  const contract = await FileOwnership.deploy(backendWallet);
  
  console.log("⏳ Waiting for deployment confirmation...");
  await contract.waitForDeployment();

  const address = await contract.getAddress();
  console.log("✅ FileOwnership deployed to:", address);
  console.log("📝 Transaction hash:", contract.deploymentTransaction().hash);
  
  // Save contract address
  const fs = require("fs");
  fs.writeFileSync(
    "./deployed-address.json",
    JSON.stringify({ 
      address: address,
      backendWallet: backendWallet,
      deployer: deployer.address,
      network: "sepolia"
    }, null, 2)
  );
  
  console.log("💾 Contract address saved to deployed-address.json");
  
  // IMPORTANT: Tell user to update backend .env
  console.log("\n⚠️  IMPORTANT: Update your backend/.env file:");
  console.log(`CONTRACT_ADDRESS=${address}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });