import { googleSignInAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";

export function GoogleButton({ next, label = "Continue with Google" }: { next: string; label?: string }) {
  return <form action={googleSignInAction}>
    <input type="hidden" name="next" value={next} />
    <Button variant="secondary" size="lg" className="w-full">
      <svg aria-hidden viewBox="0 0 48 48" className="size-5"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.8 6C12.3 13.6 17.6 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/><path fill="#FBBC05" d="M10.4 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.8-6C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.8-6z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.4 0-11.7-4.1-13.6-9.8l-7.8 6C6.6 42.6 14.6 48 24 48z"/></svg>
      {label}
    </Button>
  </form>;
}

export function OrDivider() {
  return <div className="my-6 flex items-center gap-3 text-xs font-semibold tracking-widest text-subtle uppercase"><span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" /></div>;
}
