import { z } from "zod";
import { api, local, supabase } from "@/server/access";
import { check } from "@/lib/model";
export function POST(req: Request) {
  return api(req, async () => {
    check(!local, "Local accounts do not require activation.");
    const { token, password } = z
      .object({
        token: z.string().min(12).max(256),
        password: z.string().min(12).max(128),
      })
      .parse(await req.json());
    const auth = supabase().auth;
    const verification = await auth.verifyOtp({
      type: "invite",
      token_hash: token,
    });
    check(
      !verification.error && verification.data.user,
      "Invalid or expired invitation.",
    );
    const { error } = await auth.updateUser({ password });
    check(!error, "Unable to update the password. Contact the owner.");
    await auth.signOut();
    return { ok: true };
  });
}
