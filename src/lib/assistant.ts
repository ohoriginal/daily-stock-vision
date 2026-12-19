import { z } from 'zod';

export const catalogProduct = z.object({ id: z.string(), name: z.string(), category: z.string().default(''), price: z.number().finite(), cost: z.number().finite().default(0), stock: z.number().finite() });
export const catalogCustomer = z.object({ id: z.string(), name: z.string() });
export const intentSchema = z.object({
  action: z.enum(['consulta','venda','pedido','cliente','servico','ajuda']),
  message: z.string().max(2000),
  items: z.array(z.object({ productId: z.string(), qty: z.number().finite() })).max(100),
  customerId: z.string().nullable(), payment: z.enum(['dinheiro','pix','credito','debito','outro']).nullable(),
  name: z.string().nullable(), phone: z.string().nullable(), work: z.string().nullable(),
  customerName: z.string().nullable(), deadline: z.string().nullable(), price: z.number().finite().nullable(),
  technician: z.string().nullable(), notes: z.string().nullable(),
});
export type Intent = z.infer<typeof intentSchema>;
export type CatalogProduct = z.infer<typeof catalogProduct>;
export type Proposal = Omit<Intent, 'items'> & { items: (Intent['items'][number] & { name: string; category: string; price: number; stock: number })[]; total: number; customerName: string | null };
export type Prepared = { message: string; proposal: Proposal | null; id: string | null };

/** Resolve only registered IDs; totals and availability never come from the model. */
export function resolveIntent(intent: Intent, products: CatalogProduct[], customers: z.infer<typeof catalogCustomer>[]): Prepared {
  const unique = new Map<string, number>();
  for (const item of intent.items) unique.set(item.productId, (unique.get(item.productId) ?? 0) + item.qty);
  const items: Proposal['items'] = [];
  for (const [id, qty] of unique) {
    const p = products.find(p => p.id === id);
    if (!p) throw new Error('Produto não encontrado. Fale o nome completo do produto.');
    if (intent.action !== 'consulta' && (!Number.isInteger(qty) || qty <= 0 || qty > 100000)) throw new Error('Informe uma quantidade inteira maior que zero.');
    if (intent.action === 'venda' && qty > p.stock) throw new Error(`Estoque insuficiente: ${p.name} tem ${p.stock} unidade(s).`);
    if (intent.action === 'venda' && p.price < 0) throw new Error(`Corrija o preço de ${p.name} antes de vender.`);
    items.push({ productId: id, qty, name: p.name, category: p.category || 'Sem categoria', price: p.price, stock: p.stock });
  }
  if (intent.action === 'consulta') return { message: items.length ? items.map(p => `${p.name} · ${p.category}: ${p.stock} unidade(s) em estoque.`).join('\n') : intent.message, proposal: null, id: null };
  if (intent.action === 'ajuda') return { message: intent.message, proposal: null, id: null };
  if ((intent.action === 'venda' || intent.action === 'pedido') && !items.length) throw new Error('Informe o produto e a quantidade.');
  if (intent.action === 'venda' && !intent.payment) throw new Error('Informe a forma de pagamento: dinheiro, Pix, crédito ou débito.');
  const customer = intent.customerId ? customers.find(c => c.id === intent.customerId) : null;
  if (intent.customerId && !customer) throw new Error('Cliente não encontrado. Informe o nome de um cliente cadastrado.');
  if (intent.action === 'cliente') {
    if (!intent.name?.trim()) throw new Error('Informe o nome do novo cliente.');
    if (customers.some(c => c.name.trim().toLocaleLowerCase() === intent.name?.trim().toLocaleLowerCase())) throw new Error('Já existe um cliente com esse nome.');
  }
  if (intent.action === 'servico') {
    if (!intent.work?.trim() || !intent.customerName?.trim() || !intent.deadline || intent.price === null) throw new Error('Informe serviço, nome do cliente, prazo e valor para abrir a ordem.');
    if (intent.price < 0 || !/^\d{4}-\d{2}-\d{2}$/.test(intent.deadline) || !Number.isFinite(Date.parse(intent.deadline)) || intent.deadline < new Date().toISOString().slice(0,10)) throw new Error('Informe valor e prazo válidos para a ordem de serviço.');
  }
  return { message: 'Confira os dados abaixo. Nada foi salvo ainda.', id: null, proposal: { ...intent, items, customerName: customer?.name ?? intent.customerName, total: intent.action === 'servico' ? intent.price ?? 0 : Math.round(items.reduce((sum,p) => sum+p.qty*p.price,0)*100)/100 } };
}
