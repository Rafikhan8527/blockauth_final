import { ethers } from 'ethers';
import dotenv from 'dotenv';
import chalk from 'chalk';

dotenv.config();

async function testBlockchain() {
    console.log(chalk.cyan('\n🔍 Testing Blockchain Connection\n'));
    
    // 1. Test RPC connection
    console.log(chalk.blue('1. Connecting to Sepolia...'));
    const provider = new ethers.JsonRpcProvider(process.env.BLOCKCHAIN_RPC);
    
    try {
        const network = await provider.getNetwork();
        console.log(chalk.green(`   ✅ Connected to: ${network.name} (chainId: ${network.chainId})`));
        
        // Should show: chainId: 11155111 (Sepolia)
    } catch (error) {
        // 🔥 FIX: Type assertion for error
        const err = error as Error;
        console.log(chalk.red(`   ❌ Connection failed: ${err.message}`));
        return;
    }
    
    // 2. Test wallet
    console.log(chalk.blue('\n2. Checking wallet...'));
    try {
        const wallet = new ethers.Wallet(process.env.PRIVATE_KEY!, provider);
        const address = await wallet.getAddress();
        const balance = await provider.getBalance(address);
        
        console.log(chalk.green(`   ✅ Wallet address: ${address}`));
        console.log(chalk.green(`   ✅ Balance: ${ethers.formatEther(balance)} ETH`));
        
        if (balance === 0n) {
            console.log(chalk.yellow(`   ⚠️  Warning: Wallet has 0 ETH - need Sepolia ETH for gas fees`));
            console.log(chalk.yellow(`      Get free Sepolia ETH from: https://sepoliafaucet.com/`));
        }
    } catch (error) {
        // 🔥 FIX: Type assertion for error
        const err = error as Error;
        console.log(chalk.red(`   ❌ Wallet error: ${err.message}`));
        return;
    }
    
    // 3. Test contract
    console.log(chalk.blue('\n3. Checking contract...'));
    try {
        const contract = new ethers.Contract(
            process.env.CONTRACT_ADDRESS!,
            [
                "function getBackendWallet() external view returns (address)",
                "function verifyFile(bytes32 fileHash) external view returns (bool, address, uint256)"
            ],
            provider
        );
        
        // Try to call contract
        const backendWallet = await contract.getBackendWallet();
        console.log(chalk.green(`   ✅ Contract exists at: ${process.env.CONTRACT_ADDRESS}`));
        console.log(chalk.green(`   ✅ Backend wallet: ${backendWallet}`));
        
    } catch (error) {
        // 🔥 FIX: Type assertion for error
        const err = error as Error;
        console.log(chalk.red(`   ❌ Contract error: ${err.message}`));
        if (err.message.includes('call revert exception')) {
            console.log(chalk.yellow(`      ⚠️  Contract might not exist or has different ABI`));
        }
    }
    
    // 4. Test with your file
    console.log(chalk.blue('\n4. Testing file verification...'));
    try {
        const contract = new ethers.Contract(
            process.env.CONTRACT_ADDRESS!,
            [
                "function verifyFile(bytes32 fileHash) external view returns (bool, address, uint256)"
            ],
            provider
        );
        
        // Your file hash from database
        const fileHash = '0x7a9899dee4f48f84900f6fd7db01cb81c54a96a9a46dd4a3ccf7c11c3b611196';
        
        const [isRegistered, owner, timestamp] = await contract.verifyFile(fileHash);
        
        if (isRegistered) {
            console.log(chalk.green(`   ✅ File IS registered!`));
            console.log(chalk.gray(`      Owner: ${owner}`));
            console.log(chalk.gray(`      Timestamp: ${new Date(Number(timestamp) * 1000).toLocaleString()}`));
        } else {
            console.log(chalk.yellow(`   ⚠️  File is NOT registered yet`));
        }
        
    } catch (error) {
        // 🔥 FIX: Type assertion for error
        const err = error as Error;
        console.log(chalk.red(`   ❌ Verification error: ${err.message}`));
    }
}

testBlockchain();