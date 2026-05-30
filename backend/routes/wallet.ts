// backend/routes/wallet.ts
import express from "express";
import { createClient } from "@supabase/supabase-js";
import { ethers } from "ethers";
import { authMiddleware } from "../middleware/auth";

const router = express.Router();

router.post("/verify", authMiddleware, async (req: any, res: any) => {
  try {
    const { address, signature, message, walletType } = req.body;

    if (!address || !signature || !message) {
      return res.status(400).json({ success: false, error: "Missing required fields" });
    }

    const recoveredAddress = ethers.verifyMessage(message, signature);

    if (recoveredAddress.toLowerCase() !== address.toLowerCase()) {
      return res.status(401).json({ success: false, error: "Signature verification failed. You do not own this wallet." });
    }

    const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_KEY!);
    const normalizedWallet = address.toLowerCase();

    const { data: existing } = await supabase.from("wallet_ownership").select("user_id").eq("wallet_address", normalizedWallet).neq("user_id", req.user!.id).maybeSingle();

    if (existing) {
      return res.status(403).json({ success: false, error: "This wallet is already registered to another user" });
    }

    const { error: upsertError } = await supabase.from("wallet_ownership").upsert({
      wallet_address: normalizedWallet,
      user_id: req.user!.id,
      wallet_type: walletType || "unknown",
      verified_at: new Date().toISOString(),
      last_used_at: new Date().toISOString(),
      verification_method: "signature"
    }, { onConflict: "wallet_address" });

    if (upsertError) {
      return res.status(500).json({ success: false, error: "Failed to register wallet" });
    }

    await supabase.from("wallet_verification_logs").insert({
      wallet_address: normalizedWallet,
      user_id: req.user!.id,
      signature: signature.substring(0, 100),
      verified_at: new Date().toISOString(),
      ip_address: req.ip,
      user_agent: req.headers['user-agent']
    });

    res.json({ success: true, message: "Wallet verified and registered", wallet: normalizedWallet });
  } catch (error) {
    console.error("Wallet verification error:", error);
    res.status(500).json({ success: false, error: "Verification failed. Please try again." });
  }
});

router.get("/my-wallets", authMiddleware, async (req: any, res: any) => {
  try {
    const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_KEY!);
    const { data, error } = await supabase.from("wallet_ownership").select("wallet_address, wallet_type, verified_at, last_used_at").eq("user_id", req.user!.id).eq("is_active", true).order("verified_at", { ascending: false });
    if (error) throw error;
    res.json({ success: true, wallets: data || [] });
  } catch (error) {
    res.status(500).json({ success: false, error: "Failed to fetch wallets" });
  }
});

export default router;