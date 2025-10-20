import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from "react";
import { useAccount } from "wagmi";
import { TokenInput } from "./TokenInput";
import { parseAmount, formatBigint } from "../lib/math";
import { useWithdraw } from "../hooks/useWithdraw";
import { usePoolState } from "../hooks/usePoolState";
const TOKEN_LABEL = {
    WETH: { symbol: "ETH", decimals: 18 },
    USDC: { symbol: "USDC", decimals: 6 }
};
const sanitizeInput = (value) => {
    const normalized = value.replace(/,/g, ".");
    if (normalized === ".")
        return "0.";
    return normalized.replace(/[^0-9.]/g, "");
};
export function WithdrawInterface() {
    const { isConnected, address } = useAccount();
    const { merkleRoot } = usePoolState();
    const withdraw = useWithdraw();
    const [token, setToken] = useState("USDC");
    const [amountRaw, setAmountRaw] = useState("0.0");
    useEffect(() => {
        setAmountRaw("0.0");
    }, [token]);
    const decimals = TOKEN_LABEL[token].decimals;
    const amount = useMemo(() => parseAmount(amountRaw || "0", decimals), [amountRaw, decimals]);
    const buttonLabel = useMemo(() => {
        if (!isConnected)
            return "Connect wallet";
        switch (withdraw.phase) {
            case "preparing":
                return "Preparing withdrawal";
            case "awaitingSignature":
                return "Confirm in wallet";
            case "pending":
                return "Awaiting confirmation";
            case "confirmed":
                return "Withdrawal complete";
            case "error":
                return "Retry withdrawal";
            default:
                return "Withdraw";
        }
    }, [withdraw.phase, isConnected]);
    const availableBalance = withdraw.balances[token] ?? 0n;
    const formattedAvailable = formatBigint(availableBalance, decimals, 6);
    const buttonDisabled = !isConnected ||
        amount <= 0n ||
        amount > availableBalance ||
        ["preparing", "awaitingSignature", "pending"].includes(withdraw.phase);
    const formatForInput = (value, tokenDecimals) => {
        const scale = 10n ** BigInt(tokenDecimals);
        const integer = value / scale;
        const fraction = value % scale;
        if (fraction === 0n)
            return integer.toString();
        return `${integer.toString()}.${fraction
            .toString()
            .padStart(tokenDecimals, "0")
            .replace(/0+$/, "")}`;
    };
    const handleMax = () => {
        setAmountRaw(formatForInput(availableBalance, decimals));
    };
    const caption = amount > 0n
        ? `~ ${formatBigint(amount, decimals, 4)} ${TOKEN_LABEL[token].symbol}`
        : undefined;
    const handleWithdraw = async () => {
        if (buttonDisabled)
            return;
        try {
            await withdraw.executeWithdraw({
                token,
                amount,
                merkleRoot
            });
        }
        catch (error) {
            // errors are handled in hook state
            console.error("Withdraw failed", error);
        }
    };
    return (_jsx("section", { className: "w-full max-w-3xl rounded-3xl bg-surface/90 p-8 backdrop-blur-xl shadow-[0_30px_80px_rgba(0,0,0,0.35)]", children: _jsxs("div", { className: "flex flex-col gap-6", children: [_jsxs("header", { children: [_jsx("p", { className: "text-xs uppercase tracking-[0.25em] text-primary/80", children: "Unshield \u00B7 Withdraw" }), _jsx("h2", { className: "mt-3 text-2xl font-semibold tracking-tight", children: "Exit back to your public wallet." }), _jsx("p", { className: "mt-2 text-sm text-neutral-400", children: "Generate a nullifier and request tokens from the vault. Proof verification is simplified for the hackathon demo." })] }), _jsxs("div", { className: "space-y-5", children: [_jsx("div", { className: "flex gap-3", children: ["USDC", "WETH"].map((option) => (_jsx("button", { type: "button", onClick: () => setToken(option), className: `flex-1 rounded-xl border border-transparent px-4 py-3 text-sm font-medium transition ${token === option
                                    ? "bg-primary text-white shadow-[0_12px_30px_rgba(255,0,122,0.25)]"
                                    : "bg-surfaceMuted text-neutral-300 hover:bg-surfaceHighlight"}`, children: TOKEN_LABEL[option].symbol }, option))) }), _jsx(TokenInput, { label: "Withdraw amount", value: amountRaw, onChange: (next) => setAmountRaw(sanitizeInput(next)), tokenSymbol: TOKEN_LABEL[token].symbol, tokenLabel: "Public", placeholder: "0.0", caption: caption }), _jsxs("div", { className: "flex items-center justify-between text-xs text-neutral-500", children: [_jsxs("span", { children: ["Available:", " ", _jsxs("span", { className: "text-neutral-300", children: [formattedAvailable, " ", TOKEN_LABEL[token].symbol] })] }), _jsx("button", { type: "button", onClick: handleMax, className: "text-primary transition hover:underline", children: "Max" })] }), _jsx("button", { type: "button", onClick: handleWithdraw, disabled: buttonDisabled, className: `w-full rounded-2xl py-4 text-lg font-semibold transition ${buttonDisabled
                                ? "cursor-not-allowed bg-neutral-700 text-neutral-500"
                                : "bg-primary text-white shadow-[0_18px_40px_rgba(255,0,122,0.35)] hover:brightness-110"}`, children: buttonLabel }), withdraw.error ? (_jsx("p", { className: "rounded-2xl bg-red-500/10 px-4 py-3 text-sm text-red-300", children: withdraw.error })) : null, withdraw.txHash ? (_jsxs("p", { className: "break-all text-xs text-neutral-500", children: ["Tx: ", withdraw.txHash] })) : null, !withdraw.error && withdraw.phase === "confirmed" ? (_jsxs("p", { className: "rounded-2xl bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200", children: ["Withdrawal succeeded. Check your wallet balance for", " ", TOKEN_LABEL[token].symbol, "."] })) : null, !address ? (_jsx("p", { className: "text-xs text-neutral-500", children: "Connect a wallet to withdraw assets." })) : null] })] }) }));
}
