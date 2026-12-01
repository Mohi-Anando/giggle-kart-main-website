"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Boxes, CircleDollarSign, LogOut, PackageCheck, RefreshCw, ShieldCheck, ShoppingBag, TriangleAlert } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

type Order = { id: string; order_number: string; customer_name: string; phone: string; total: number; payment_status: string; status: string; created_at: string; payment_method: string; order_items: { product_name: string; color_name: string; size_label: string; quantity: number }[] };
type Product = { id: string; name: string; regular_price: number; active: boolean; is_preorder: boolean; variants: { stock: number }[] };
const stages = ["pending", "confirmed", "processing", "packed", "shipped", "delivered", "cancelled"];
const cash = (value: number) => `৳${value.toLocaleString("en-BD")}`;

export default function AdminPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [allowed, setAllowed] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [tab, setTab] = useState<"orders" | "products">("orders");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState("");

  const loadData = useCallback(async () => {
    const [{ data: orderData, error: orderError }, { data: productData, error: productError }] = await Promise.all([
      supabase.from("orders").select("id,order_number,customer_name,phone,total,payment_status,status,created_at,payment_method,order_items(product_name,color_name,size_label,quantity)").order("created_at", { ascending: false }).limit(100),
      supabase.from("products").select("id,name,regular_price,active,is_preorder,variants:product_variants(stock)").order("created_at", { ascending: false }).limit(100),
    ]);
    if (orderError || productError) setMessage("Could not load admin data. Check the staff account and access policies.");
    setOrders((orderData ?? []) as unknown as Order[]);
    setProducts((productData ?? []) as unknown as Product[]);
  }, []);

  const checkStaff = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { setAllowed(false); setLoading(false); return; }
    const { data, error } = await supabase.rpc("is_active_staff");
    setAllowed(!error && data === true);
    if (!error && data === true) await loadData();
    else setMessage("This account is not authorized for the Giggle Kart admin dashboard.");
    setLoading(false);
  }, [loadData]);

  useEffect(() => {
    void checkStaff();
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => { void checkStaff(); });
    return () => subscription.unsubscribe();
  }, [checkStaff]);

  async function signIn(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy("login"); setMessage("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setMessage("Sign in failed. Check your email and password.");
    else await checkStaff();
    setBusy("");
  }
  async function changeStatus(order: Order, status: string) {
    setBusy(order.id);
    const { error } = await supabase.from("orders").update({ status }).eq("id", order.id);
    if (error) setMessage("Could not update order status.");
    else setOrders((list) => list.map((item) => item.id === order.id ? { ...item, status } : item));
    setBusy("");
  }
  async function toggleProduct(product: Product) {
    setBusy(product.id);
    const { error } = await supabase.from("products").update({ active: !product.active }).eq("id", product.id);
    if (error) setMessage("Could not update product visibility.");
    else setProducts((list) => list.map((item) => item.id === product.id ? { ...item, active: !product.active } : item));
    setBusy("");
  }

  if (loading) return <main className="grid min-h-screen place-items-center bg-[#fffaf4] text-sm text-[#7b6659]">Checking secure staff access…</main>;
  if (!allowed) return <main className="grid min-h-screen place-items-center bg-[#fffaf4] px-4 py-10"><form onSubmit={signIn} className="w-full max-w-[420px] rounded-[26px] border border-[#f0e4d9] bg-white p-7 shadow-[0_20px_70px_rgba(88,53,34,.08)] sm:p-9"><a href="/" className="text-xs font-bold text-[#d45e17]">← Back to Giggle Kart</a><div className="mx-auto mt-6 grid h-14 w-14 place-items-center rounded-2xl bg-[#fff1e5] text-[#db6417]"><ShieldCheck size={26}/></div><h1 className="mt-4 text-center font-serif text-2xl font-bold">Staff sign in</h1><p className="mt-2 text-center text-xs leading-5 text-[#8a776c]">A secure workspace for the Giggle Kart team.</p>{message&&<p className="mt-4 rounded-xl bg-[#fff1e5] p-3 text-xs text-[#a54613]">{message}</p>}<label className="mt-5 block text-[11px] font-bold">Email<input type="email" required value={email} onChange={(e)=>setEmail(e.target.value)} className="field mt-2" autoComplete="username"/></label><label className="mt-4 block text-[11px] font-bold">Password<input type="password" required value={password} onChange={(e)=>setPassword(e.target.value)} className="field mt-2" autoComplete="current-password"/></label><button disabled={busy==="login"} className="mt-6 w-full rounded-full bg-[#ed6b16] py-3.5 text-xs font-bold text-white disabled:opacity-50">{busy==="login"?"Signing in…":"Sign in securely"}</button><p className="mt-4 text-center text-[10px] text-[#9a887d]">Staff accounts are provisioned by a trusted administrator.</p></form></main>;

  const pending = orders.filter((order)=>order.status==="pending").length;
  const collected = orders.filter((order)=>order.payment_status==="verified"||order.payment_status==="partially_paid").reduce((sum,order)=>sum+(order.payment_status==="verified"?order.total:0),0);
  const lowStock = products.flatMap((product)=>product.variants).filter((variant)=>variant.stock<5).length;
  return <main className="min-h-screen bg-[#faf7f2] text-[#39231d]"><header className="border-b border-[#eee4da] bg-white"><div className="mx-auto flex max-w-[1440px] items-center justify-between px-4 py-4 sm:px-8"><div className="flex items-center gap-3"><a href="/" aria-label="Storefront" className="grid h-9 w-9 place-items-center rounded-full bg-[#fff1e5] text-[#cf5b18]"><ArrowLeft size={17}/></a><div><p className="font-serif text-lg font-bold">Giggle Kart <span className="font-sans text-xs font-semibold text-[#df6a1a]">ADMIN</span></p><p className="text-[10px] text-[#8a776c]">Your little business, all in one place</p></div></div><div className="flex items-center gap-2"><button onClick={()=>void loadData()} className="grid h-9 w-9 place-items-center rounded-full border border-[#eee4da] hover:bg-[#fff1e5]" title="Refresh"><RefreshCw size={15}/></button><button onClick={()=>void supabase.auth.signOut()} className="flex items-center gap-2 rounded-full border border-[#eee4da] px-3 py-2 text-[11px] font-bold"><LogOut size={14}/> Sign out</button></div></div></header><div className="mx-auto max-w-[1440px] px-4 py-7 sm:px-8 sm:py-10"><div className="mb-7 flex flex-wrap items-end justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#dd6a1a]">A brighter day starts here</p><h1 className="mt-1 font-serif text-3xl font-bold">Good to see you.</h1><p className="mt-1 text-xs text-[#8a776c]">Here’s a little overview of your shop today.</p></div><p className="rounded-full bg-white px-4 py-2 text-[10px] font-semibold text-[#745e51]">{new Date().toLocaleDateString("en-BD",{weekday:"long",day:"numeric",month:"long"})}</p></div>{message&&<p className="mb-4 rounded-xl bg-[#fff1e5] p-3 text-xs text-[#a54613]">{message}</p>}<div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[{label:"Orders",value:orders.length,icon:<ShoppingBag/>,tone:"text-[#db6417] bg-[#fff1e5]"},{label:"Needs a little love",value:pending,icon:<PackageCheck/>,tone:"text-[#418356] bg-[#eaf5eb]"},{label:"Verified collected",value:cash(collected),icon:<CircleDollarSign/>,tone:"text-[#7961a6] bg-[#f1ecfa]"},{label:"Low-stock variants",value:lowStock,icon:<TriangleAlert/>,tone:"text-[#b55e38] bg-[#fceee6]"}].map((stat)=><div key={stat.label} className="rounded-2xl border border-[#eee5dc] bg-white p-4 sm:p-5"><span className={`grid h-9 w-9 place-items-center rounded-xl ${stat.tone}`}>{stat.icon}</span><p className="mt-4 text-[10px] font-semibold text-[#8a776c]">{stat.label}</p><p className="mt-1 text-2xl font-extrabold">{stat.value}</p></div>)}</div><div className="mt-7 rounded-[22px] border border-[#eee5dc] bg-white"><div className="flex items-center justify-between border-b border-[#f1e9e0] px-4 py-4 sm:px-6"><div className="flex gap-2"><button onClick={()=>setTab("orders")} className={`rounded-full px-4 py-2 text-[11px] font-bold ${tab==="orders"?"bg-[#51261c] text-white":"bg-[#faf5ef] text-[#765f52]"}`}>Orders</button><button onClick={()=>setTab("products")} className={`rounded-full px-4 py-2 text-[11px] font-bold ${tab==="products"?"bg-[#51261c] text-white":"bg-[#faf5ef] text-[#765f52]"}`}>Products & stock</button></div><span className="hidden items-center gap-1.5 text-[10px] text-[#8a776c] sm:flex"><Boxes size={14}/> Live from Supabase</span></div>{tab==="orders"?<div className="divide-y divide-[#f3ece4]">{orders.length===0?<p className="p-10 text-center text-xs text-[#8a776c]">No orders yet. New guest checkouts will appear here.</p>:orders.map((order)=><div key={order.id} className="grid gap-3 px-4 py-4 sm:grid-cols-[1.1fr_1.3fr_.8fr_.8fr] sm:items-center sm:px-6"><div><p className="text-xs font-extrabold">{order.order_number}</p><p className="mt-1 text-[10px] text-[#8a776c]">{order.customer_name} · {order.phone}</p><p className="mt-1 text-[9px] text-[#a39185]">{new Date(order.created_at).toLocaleString("en-BD")}</p></div><p className="text-[10px] leading-5 text-[#735e52]">{order.order_items?.map((item)=>`${item.product_name} · ${item.color_name} / ${item.size_label} ×${item.quantity}`).join("; ")}</p><div><b className="text-xs">{cash(order.total)}</b><p className="mt-1 text-[9px] capitalize text-[#8a776c]">{order.payment_method} · {order.payment_status.replace("_"," ")}</p></div><select aria-label={`Status for ${order.order_number}`} disabled={busy===order.id} value={order.status} onChange={(e)=>void changeStatus(order,e.target.value)} className="rounded-xl border border-[#eee1d7] bg-white px-3 py-2 text-[10px] font-bold capitalize outline-none focus:border-[#ed6b16]">{stages.map((stage)=><option key={stage} value={stage}>{stage.replace("_"," ")}</option>)}</select></div>)}</div>:<div className="divide-y divide-[#f3ece4]">{products.length===0?<p className="p-10 text-center text-xs text-[#8a776c]">No products found.</p>:products.map((product)=><div key={product.id} className="flex items-center gap-4 px-4 py-4 sm:px-6"><div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#fff1e5] text-[#d5651b]"><Boxes size={17}/></div><div className="min-w-0 flex-1"><p className="truncate text-xs font-bold">{product.name}{product.is_preorder&&<span className="ml-2 text-[9px] font-semibold text-[#cd5d17]">PRE-ORDER</span>}</p><p className="mt-1 text-[10px] text-[#8a776c]">{cash(product.regular_price)} · {product.variants.reduce((n,v)=>n+v.stock,0)} units across sizes</p></div><button disabled={busy===product.id} onClick={()=>void toggleProduct(product)} className={`rounded-full px-3 py-2 text-[10px] font-bold ${product.active?"bg-[#eaf5eb] text-[#418356]":"bg-[#f5e9e4] text-[#a54e37]"}`}>{product.active?"Published":"Hidden"}</button></div>)}</div>}</div><p className="mt-5 text-center text-[10px] text-[#9a887d]">Customer data is protected by Supabase row-level security. Only active staff can access this workspace.</p></div></main>;
}
