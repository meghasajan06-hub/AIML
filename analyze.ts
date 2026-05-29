import { Router, type IRouter } from "express";
import {
  AnalyzeTextBody,
  AnalyzeUrlBody,
  AnalyzePaymentBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

type DangerLevel = "safe" | "low" | "medium" | "high" | "critical";

interface EmotionalTactic {
  name: string;
  severity: "low" | "medium" | "high";
  description: string;
}

interface AnalysisResult {
  scamProbability: number;
  dangerLevel: DangerLevel;
  trustScore: number;
  manipulationTypes: string[];
  explanation: string;
  simpleExplanation: string;
  emotionalTactics: EmotionalTactic[];
  intent: string;
  redFlags: string[];
  safetyAdvice: string;
}

function detectManipulationTactics(content: string): {
  tactics: string[];
  emotionalTactics: EmotionalTactic[];
  probability: number;
  intent: string;
  redFlags: string[];
} {
  const lower = content.toLowerCase();
  const tactics: string[] = [];
  const emotionalTactics: EmotionalTactic[] = [];
  const redFlags: string[] = [];
  let probability = 0;

  // Fear tactics
  if (/urgent|immediately|block|suspend|terminate|close|banned|illegal|arrest|police|court|action/i.test(lower)) {
    tactics.push("Fear & Urgency");
    emotionalTactics.push({
      name: "Fear Induction",
      severity: "high",
      description: "Creates panic to bypass rational thinking",
    });
    redFlags.push("Uses threatening or fear-inducing language");
    probability += 35;
  }

  // Urgency pressure
  if (/24 hours|limited time|expire|deadline|act now|don.t wait|hurry|last chance/i.test(lower)) {
    tactics.push("Artificial Urgency");
    emotionalTactics.push({
      name: "Time Pressure",
      severity: "high",
      description: "Forces quick decisions without time to verify",
    });
    redFlags.push("Artificial time pressure to prevent verification");
    probability += 30;
  }

  // Fake authority
  if (/bank|rbi|government|income tax|police|irs|official|headquarters|verified|certified/i.test(lower)) {
    tactics.push("Fake Authority");
    emotionalTactics.push({
      name: "Authority Impersonation",
      severity: "high",
      description: "Impersonates trusted institutions to gain compliance",
    });
    redFlags.push("Claims to be from a government or banking authority");
    probability += 25;
  }

  // Greed trap
  if (/won|winner|lottery|prize|reward|million|crore|cash|bonus|gift|congratulations|selected/i.test(lower)) {
    tactics.push("Greed Trap");
    emotionalTactics.push({
      name: "Reward Lure",
      severity: "medium",
      description: "Exploits desire for easy money or prizes",
    });
    redFlags.push("Promises unexpected prizes or money");
    probability += 40;
  }

  // Romance / emotional manipulation
  if (/love|dear|honey|sweetheart|darling|trust me|miss you|relationship|invest together|profit/i.test(lower)) {
    tactics.push("Emotional Attachment");
    emotionalTactics.push({
      name: "Romance Manipulation",
      severity: "high",
      description: "Builds fake emotional bond to exploit trust",
    });
    redFlags.push("Uses intimate language to build false trust");
    probability += 30;
  }

  // OTP / credentials
  if (/otp|pin|password|cvv|account number|share|send|provide|enter/i.test(lower)) {
    tactics.push("Credential Harvesting");
    emotionalTactics.push({
      name: "Information Extraction",
      severity: "high",
      description: "Tricks victim into revealing sensitive credentials",
    });
    redFlags.push("Requests OTP, password, or sensitive account details");
    probability += 50;
  }

  // KYC / verification scam
  if (/kyc|verification|update|renew|verify your|account will|link your/i.test(lower)) {
    tactics.push("Fake Verification");
    emotionalTactics.push({
      name: "False Obligation",
      severity: "medium",
      description: "Creates fake mandatory process to extract information",
    });
    redFlags.push("Claims account requires urgent KYC or verification");
    probability += 25;
  }

  // Trust exploitation
  if (/your friend|referred you|someone you know|family|help me|need your help/i.test(lower)) {
    tactics.push("Trust Exploitation");
    emotionalTactics.push({
      name: "Social Proof Manipulation",
      severity: "medium",
      description: "Exploits existing relationships and social trust",
    });
    redFlags.push("Claims referral from someone you know to build trust");
    probability += 20;
  }

  probability = Math.min(95, probability);

  let intent = "Unknown";
  if (probability >= 70) intent = "Financial fraud — attempting to steal money or credentials";
  else if (probability >= 50) intent = "Data theft — attempting to harvest personal information";
  else if (probability >= 30) intent = "Social engineering — attempting to manipulate behavior";
  else if (probability >= 15) intent = "Suspicious communication — intent unclear but patterns detected";
  else intent = "Likely legitimate communication — no major manipulation patterns found";

  return { tactics, emotionalTactics, probability, intent, redFlags };
}

function buildResult(
  content: string,
  mode: string = "standard"
): AnalysisResult {
  const { tactics, emotionalTactics, probability, intent, redFlags } =
    detectManipulationTactics(content);

  let dangerLevel: DangerLevel = "safe";
  if (probability >= 80) dangerLevel = "critical";
  else if (probability >= 60) dangerLevel = "high";
  else if (probability >= 40) dangerLevel = "medium";
  else if (probability >= 20) dangerLevel = "low";

  const trustScore = Math.max(5, 100 - probability);

  const explanation =
    probability >= 50
      ? `This message contains ${tactics.length} manipulation tactic(s): ${tactics.join(", ")}. The detected patterns are commonly used in fraud campaigns targeting vulnerable users. Scam probability is ${probability}%.`
      : probability >= 20
      ? `Some suspicious patterns were detected (${tactics.join(", ")}), but this may not be a scam. Exercise caution and verify through official channels.`
      : `No major manipulation patterns detected. This communication appears relatively safe, but always stay vigilant.`;

  const simpleExplanation =
    mode === "grandma"
      ? probability >= 50
        ? `Beta, be careful! This message is trying to ${tactics.includes("Fear & Urgency") ? "scare you" : tactics.includes("Greed Trap") ? "tempt you with false money" : "trick you"}. Real banks and government offices never send messages like this. Do not click any links or share your details. Please call a family member you trust.`
        : "This message looks mostly okay, but always be careful. If you are unsure, please ask someone you trust before doing anything."
      : probability >= 50
      ? `This message is trying to ${tactics.includes("Fear & Urgency") ? "scare you into acting quickly" : tactics.includes("Greed Trap") ? "lure you with false rewards" : "manipulate your emotions"}. Real organizations do not send messages like this. Do not respond or click any links.`
      : "No major red flags detected. Still, verify any requests through official channels before taking action.";

  const safetyAdvice =
    probability >= 50
      ? "Do NOT share any personal details, OTPs, or passwords. Do not click any links. Report this to your bank or cybercrime helpline (1930 in India). Block the sender."
      : probability >= 20
      ? "Exercise caution. If this involves money or personal data, verify through the official website or phone number — not the one provided in this message."
      : "This appears safe, but always verify unexpected requests through official channels.";

  return {
    scamProbability: probability,
    dangerLevel,
    trustScore,
    manipulationTypes: tactics,
    explanation,
    simpleExplanation,
    emotionalTactics,
    intent,
    redFlags,
    safetyAdvice,
  };
}

router.post("/analyze/text", async (req, res): Promise<void> => {
  const parsed = AnalyzeTextBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const result = buildResult(parsed.data.content, parsed.data.mode ?? "standard");
  res.json(result);
});

router.post("/analyze/url", async (req, res): Promise<void> => {
  const parsed = AnalyzeUrlBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { url } = parsed.data;
  const lower = url.toLowerCase();
  const redFlags: string[] = [];
  let probability = 0;
  const tactics: string[] = [];
  const emotionalTactics: EmotionalTactic[] = [];

  if (!lower.startsWith("https://")) {
    redFlags.push("URL does not use secure HTTPS protocol");
    probability += 20;
  }

  if (/bit\.ly|tinyurl|goo\.gl|t\.co|ow\.ly|rb\.gy|cutt\.ly/i.test(lower)) {
    redFlags.push("Shortened URL hides the real destination");
    tactics.push("Obfuscation");
    probability += 30;
  }

  if (/login|signin|verify|update|confirm|secure|account|banking|paypal|amazon|google/i.test(lower)) {
    if (/xn--|[0-9]{4,}|[а-яА-Я]/.test(url)) {
      redFlags.push("Suspected homograph/IDN attack — characters may look legitimate but are not");
      tactics.push("Identity Spoofing");
      probability += 40;
    } else {
      redFlags.push("URL contains sensitive keywords (login, verify) — check domain carefully");
      probability += 15;
    }
  }

  if (/free|win|prize|gift|reward|lucky|bonus/i.test(lower)) {
    tactics.push("Greed Trap");
    emotionalTactics.push({
      name: "Reward Lure",
      severity: "medium",
      description: "URL promises gifts or prizes to lure clicks",
    });
    redFlags.push("URL contains reward or prize keywords");
    probability += 25;
  }

  if (/\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}/.test(url)) {
    redFlags.push("URL uses raw IP address instead of domain name");
    tactics.push("Infrastructure Obfuscation");
    probability += 35;
  }

  probability = Math.min(90, probability);

  const result: AnalysisResult = {
    scamProbability: probability,
    dangerLevel: probability >= 70 ? "critical" : probability >= 50 ? "high" : probability >= 30 ? "medium" : probability >= 10 ? "low" : "safe",
    trustScore: Math.max(10, 100 - probability),
    manipulationTypes: tactics,
    explanation: redFlags.length > 0
      ? `This URL has ${redFlags.length} suspicious characteristic(s). ${redFlags.join(". ")}.`
      : "No major red flags detected in this URL.",
    simpleExplanation: probability >= 50
      ? "This link looks dangerous. Do not click it. If you need to visit a website, go to it directly by typing the address yourself."
      : probability >= 20
      ? "This link has some suspicious signs. Be careful and verify before clicking."
      : "This link appears safe, but always check the website name carefully before entering any personal details.",
    emotionalTactics,
    intent: probability >= 50 ? "Phishing — designed to steal your credentials or infect your device" : "Unclear — exercise caution",
    redFlags,
    safetyAdvice: probability >= 50
      ? "Do NOT click this link. If you already clicked it, do not enter any personal details. Run a virus scan on your device."
      : "Verify the URL carefully. Look for typos in the domain name. Only visit sites you trust.",
  };

  res.json(result);
});

router.post("/analyze/payment", async (req, res): Promise<void> => {
  const parsed = AnalyzePaymentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { description, amount, sender } = parsed.data;
  const content = `${description} ${sender ?? ""} amount:${amount ?? "unknown"}`;
  const { tactics, emotionalTactics, probability: baseProbability, redFlags } = detectManipulationTactics(content);

  let probability = baseProbability;
  const extraRedFlags = [...redFlags];

  if (amount && amount > 10000) {
    extraRedFlags.push("Large payment amount requested from unknown source");
    probability += 15;
  }

  if (/request|collect|collect payment|send money|transfer/i.test(description)) {
    extraRedFlags.push("Payment collection framing detected — verify the requester's identity");
    probability += 10;
  }

  if (/fake|confirm|paid|success|received/i.test(description)) {
    extraRedFlags.push("Possible fake payment confirmation scam — do not release goods/services");
    tactics.push("Fake Confirmation");
    probability += 30;
  }

  probability = Math.min(95, probability);

  const result: AnalysisResult = {
    scamProbability: probability,
    dangerLevel: probability >= 70 ? "critical" : probability >= 50 ? "high" : probability >= 30 ? "medium" : probability >= 10 ? "low" : "safe",
    trustScore: Math.max(5, 100 - probability),
    manipulationTypes: tactics,
    explanation: extraRedFlags.length > 0
      ? `This payment request has ${extraRedFlags.length} red flag(s): ${extraRedFlags.join(". ")}.`
      : "No major fraud patterns detected in this payment request.",
    simpleExplanation: probability >= 50
      ? "This payment request looks very suspicious. Do not transfer any money. Verify the request by calling the person directly using a number you already know."
      : "This payment request seems okay, but always double-check before sending money.",
    emotionalTactics,
    intent: probability >= 50 ? "Payment fraud — attempting to steal money through deceptive request" : "Uncertain — verify through official channels",
    redFlags: extraRedFlags,
    safetyAdvice: probability >= 50
      ? "Do NOT make this payment. Call the requester on a known number to verify. Real organizations never request money through unofficial channels."
      : "Verify the payment request directly with the sender through a trusted phone number before transferring money.",
  };

  res.json(result);
});

export default router;
