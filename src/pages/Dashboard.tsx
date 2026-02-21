import { useState, useRef } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Wallet, Send, History, LogOut, RefreshCw, User, Eye, EyeOff,
  IndianRupee, ArrowDownLeft, ArrowUpRight, Phone, Mail, CreditCard, Shield,
} from "lucide-react";
import { z } from "zod";

const transferSchema = z.object({
  receiverId: z.string().trim().min(1, "Receiver Customer ID is required").max(20, "ID too long"),
  amount: z.number().positive("Amount must be greater than ₹0").max(1000000, "Maximum transfer: ₹10,00,000"),
});

const Dashboard = () => {
  const { profile, signOut, refreshProfile, session } = useAuth();
  const { toast } = useToast();
  const [receiverId, setReceiverId] = useState("");
  const [amount, setAmount] = useState("");
  const [transferring, setTransferring] = useState(false);
  const [showBalance, setShowBalance] = useState(false);
  const [balanceLoading, setBalanceLoading] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [showTransfer, setShowTransfer] = useState(false);
  const [balanceToken, setBalanceToken] = useState<string | null>(null);
  const [transferToken, setTransferToken] = useState<string | null>(null);
  const transferRef = useRef<HTMLDivElement>(null);

  const { data: transactions, refetch: refetchTransactions, isLoading: txLoading } = useQuery({
    queryKey: ["transactions", profile?.id],
    queryFn: async () => {
      if (!profile) return [];
      const { data, error } = await supabase
        .from("transactions")
        .select("*")
        .or(`sender_id.eq.${profile.id},receiver_id.eq.${profile.id}`)
        .order("created_at", { ascending: false })
        .limit(5);
      if (error) throw error;
      return data;
    },
    enabled: !!profile,
  });

  const logAuditToken = async (action: string, metadata: Record<string, any> = {}) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      await supabase.from("audit_logs").insert({
        user_id: user.id,
        action,
        metadata,
      });
    } catch {}
  };

  const handleCheckBalance = async () => {
    if (showBalance) {
      setShowBalance(false);
      setBalanceToken(null);
      return;
    }
    setBalanceLoading(true);
    await refreshProfile();
    await logAuditToken("check_balance", { customer_id: profile?.customer_id });
    setBalanceToken(session?.access_token ?? null);
    setShowBalance(true);
    setBalanceLoading(false);
  };

  const scrollToTransfer = () => {
    setShowTransfer(true);
    setTimeout(() => transferRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 100);
  };

  const handleTransferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = transferSchema.safeParse({ receiverId: receiverId.trim(), amount: Number(amount) });
    if (!result.success) {
      toast({ title: "Validation Error", description: result.error.errors[0].message, variant: "destructive" });
      return;
    }
    setConfirmOpen(true);
  };

  const executeTransfer = async () => {
    if (!profile) return;
    setTransferring(true);
    try {
      const { data, error } = await supabase.rpc("transfer_money", {
        p_sender_customer_id: profile.customer_id,
        p_receiver_customer_id: receiverId.trim(),
        p_amount: Number(amount),
      });
      if (error) throw error;
      const response = data as any;
      if (!response.success) throw new Error(response.error);

      toast({ title: "Transfer Successful!", description: `₹${Number(amount).toLocaleString("en-IN")} sent successfully. New balance: ₹${Number(response.new_balance).toLocaleString("en-IN")}` });

      // Log audit token for transfer
      await logAuditToken("money_transfer", {
        sender_customer_id: profile.customer_id,
        receiver_customer_id: receiverId.trim(),
        amount: Number(amount),
        transaction_id: response.transaction_id,
      });
      setTransferToken(session?.access_token ?? null);

      setReceiverId("");
      setAmount("");
      setShowBalance(false);
      await refreshProfile();
      refetchTransactions();

      // Kafka event (non-critical)
      try {
        await supabase.functions.invoke("kafka-producer", {
          body: { event: "transfer", sender: profile.customer_id, receiver: receiverId.trim(), amount: Number(amount), transaction_id: response.transaction_id },
        });
      } catch {}
    } catch (err: any) {
      toast({ title: "Transfer Failed", description: err.message, variant: "destructive" });
    } finally {
      setTransferring(false);
    }
  };

  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background banking-bg">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="w-8 h-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Loading your account...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background banking-bg">
      {/* Header */}
      <header className="border-b border-border/30 bg-card/40 backdrop-blur-xl sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center shadow-lg">
              <Shield className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">SecureBank</h1>
              <p className="text-xs text-muted-foreground">Welcome, {profile.name}</p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={signOut} className="glass-card border-border/30">
            <LogOut className="w-4 h-4 mr-2" /> Sign Out
          </Button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        {/* Profile Card */}
        <Card className="glass-card-strong rounded-2xl overflow-hidden">
          <div className="gradient-primary h-2" />
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
                <User className="w-7 h-7 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-xl truncate">{profile.name}</p>
                <div className="flex flex-wrap gap-x-5 gap-y-1 mt-2 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1.5"><CreditCard className="w-3.5 h-3.5" /> {profile.customer_id}</span>
                  <span className="flex items-center gap-1.5"><Mail className="w-3.5 h-3.5" /> {profile.email}</span>
                  <span className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5" /> {profile.mobile}</span>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary capitalize">
                    {profile.account_type}
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
            onClick={handleCheckBalance}
            disabled={balanceLoading}
            className="glass-card rounded-2xl p-6 text-left hover:shadow-2xl transition-all duration-300 group cursor-pointer"
          >
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                {balanceLoading ? (
                  <RefreshCw className="w-6 h-6 text-primary animate-spin" />
                ) : showBalance ? (
                  <EyeOff className="w-6 h-6 text-primary" />
                ) : (
                  <IndianRupee className="w-6 h-6 text-primary" />
                )}
              </div>
              <div>
                <p className="font-semibold text-base">{showBalance ? "Hide Balance" : "Check Balance"}</p>
                {showBalance ? (
                  <>
                    <p className="text-3xl font-bold text-primary mt-1">
                      ₹{Number(profile.balance).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </p>
                    {balanceToken && (
                      <div className="mt-2 p-2 rounded-lg bg-muted/50 border border-border/40">
                        <p className="text-[10px] font-medium text-muted-foreground mb-0.5">JWT Token</p>
                        <p className="text-[9px] text-muted-foreground break-all font-mono leading-tight select-all">
                          {balanceToken}
                        </p>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground mt-0.5">Tap to view your current balance</p>
                )}
              </div>
            </div>
          </button>

          <button
            onClick={scrollToTransfer}
            className="glass-card rounded-2xl p-6 text-left hover:shadow-2xl transition-all duration-300 group cursor-pointer"
          >
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-accent/10 flex items-center justify-center group-hover:bg-accent/20 transition-colors">
                <Send className="w-6 h-6 text-accent" />
              </div>
              <div>
                <p className="font-semibold text-base">Money Transfer</p>
                <p className="text-sm text-muted-foreground mt-0.5">Send money to another account instantly</p>
              </div>
            </div>
          </button>
        </div>

        {/* Transfer Form */}
        {showTransfer && (
        <div ref={transferRef}>
          <Card className="glass-card-strong rounded-2xl">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2.5 text-lg">
                <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center">
                  <Send className="w-4 h-4 text-accent" />
                </div>
                Transfer Money
              </CardTitle>
              <CardDescription>Send money securely to another SecureBank customer</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleTransferSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="receiverId">Receiver Customer ID</Label>
                  <Input id="receiverId" placeholder="e.g. CUST002" value={receiverId}
                    onChange={(e) => setReceiverId(e.target.value)} required disabled={transferring} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="amount">Amount (₹)</Label>
                  <Input id="amount" type="number" placeholder="Enter amount" min="1" step="0.01"
                    value={amount} onChange={(e) => setAmount(e.target.value)} required disabled={transferring} />
                </div>
                <Button type="submit" className="w-full gradient-primary text-primary-foreground shadow-lg h-11" disabled={transferring || !receiverId.trim() || !amount}>
                  {transferring ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                      Processing Transfer...
                    </span>
                  ) : (
                    <>Send Money <Send className="ml-2 h-4 w-4" /></>
                  )}
                </Button>
              </form>
              {transferToken && (
                <div className="mt-4 p-3 rounded-lg bg-muted/50 border border-border/40">
                  <p className="text-xs font-medium text-muted-foreground mb-1">Transfer JWT Token</p>
                  <p className="text-[9px] text-muted-foreground break-all font-mono leading-tight select-all">
                    {transferToken}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
        )}

        {/* Confirmation Dialog */}
        <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <AlertDialogContent className="glass-card-strong rounded-2xl">
            <AlertDialogHeader>
              <AlertDialogTitle>Confirm Transfer</AlertDialogTitle>
              <AlertDialogDescription className="space-y-2">
                <span className="block">You are about to send:</span>
                <span className="block text-2xl font-bold text-foreground">₹{Number(amount || 0).toLocaleString("en-IN")}</span>
                <span className="block">To Customer ID: <strong className="text-foreground">{receiverId}</strong></span>
                <span className="block text-xs mt-2">This action cannot be undone.</span>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={transferring}>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={executeTransfer} disabled={transferring}
                className="gradient-primary text-primary-foreground">
                {transferring ? "Processing..." : "Confirm & Send"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Recent Transactions */}
        <Card className="glass-card-strong rounded-2xl">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2.5 text-lg">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                <History className="w-4 h-4 text-primary" />
              </div>
              Recent Transactions
            </CardTitle>
            <CardDescription>Your last 5 transactions</CardDescription>
          </CardHeader>
          <CardContent>
            {txLoading ? (
              <div className="flex justify-center py-8">
                <RefreshCw className="w-5 h-5 animate-spin text-muted-foreground" />
              </div>
            ) : !transactions?.length ? (
              <div className="text-center py-10">
                <Wallet className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">No transactions yet</p>
                <p className="text-xs text-muted-foreground/70 mt-1">Your transaction history will appear here</p>
              </div>
            ) : (
              <div className="space-y-2">
                {transactions.map((tx) => {
                  const isSender = tx.sender_id === profile.id;
                  return (
                    <div key={tx.id} className="flex items-center justify-between p-3 rounded-xl bg-background/50 hover:bg-background/80 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isSender ? "bg-destructive/10" : "bg-accent/10"}`}>
                          {isSender ? <ArrowUpRight className="w-5 h-5 text-destructive" /> : <ArrowDownLeft className="w-5 h-5 text-accent" />}
                        </div>
                        <div>
                          <p className="text-sm font-medium">{isSender ? "Money Sent" : "Money Received"}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(tx.created_at).toLocaleDateString("en-IN", {
                              day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
                            })}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className={`font-bold text-sm ${isSender ? "text-destructive" : "text-accent"}`}>
                          {isSender ? "-" : "+"}₹{Number(tx.amount).toLocaleString("en-IN")}
                        </span>
                        <p className="text-xs text-muted-foreground capitalize">{tx.status}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default Dashboard;
