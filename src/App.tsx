import { useState, useEffect, FC, ChangeEvent, FormEvent, useMemo } from 'react';
import './App.css';

// Blueprints - TODO move to separate module
interface Expense {
  id: number;
  date: string;
  category: string;
  amount: number;
  currency: 'SEK' | 'EUR';
}

interface NewExpenseForm
{
  date: string;
  category: string;
  amount: string;
  currency: 'SEK' | 'EUR';
}

const initialNewExpense: NewExpenseForm =
{
  date: '',
  category: '',
  amount: '',
  currency: 'SEK',
};

//Helper function to show the trash bin icon
const TrashIcon: FC = () =>
(
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="trash-icon">
    <path d="M3 6h18" />
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    <line x1="10" y1="11" x2="10" y2="17" />
    <line x1="14" y1="11" x2="14" y2="17" />
  </svg>
);



// App with its logic, handle functions, React hooks, ecc...
const App: FC = () =>
{
  
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [newExpense, setNewExpense] = useState<NewExpenseForm>(initialNewExpense);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  
  //Calculates the total - consider actually moving this to the backend
  const expenseTotals = useMemo(() =>
  {
    return expenses.reduce((totalAmount, currentExpense) =>  // For myself: consider using a different loop, not a huge fan of reduce
    {
      const { currency, amount } = currentExpense;
      
      if (!totalAmount[currency])      // Only if it's the first time we are using this currency
      {
        totalAmount[currency] = 0;
      }

      totalAmount[currency] += amount;

      return totalAmount;

    }, {} as Record<'SEK' | 'EUR', number>); 

  }, [expenses]); // This I added to make sure we use this code only when expenses changes
  
  useEffect(() =>
  {
    const fetchExpenses = async () =>
    {
      try
      {
        const response = await fetch('http://172.17.26.174:5000/api/expenses');
        if (!response.ok)
        {
          throw new Error('Failed to fetch expenses from the server.');
        }
        const data: Expense[] = await response.json();
        setExpenses(data);
      }
      catch (err: any)
      {
        setError(err.message);
      }
      finally
      {
        setIsLoading(false);
      }
    };
    fetchExpenses();
  }, []);

  
  const handleNewExpenseChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
  {
    const { name, value } = e.target;
    setNewExpense(prev => ({ ...prev, [name]: value }));
  };

  const handleAddExpense = async (e: FormEvent<HTMLFormElement>) =>
  {
    e.preventDefault();
    if (!newExpense.date || !newExpense.category || !newExpense.amount)
    {
      setError('Missing field');
      return;
    }
    
    const amountAsFloat = parseFloat(newExpense.amount);
    if (isNaN(amountAsFloat) || amountAsFloat <= 0)
    {
      setError('Amount must be a positive number.');
      return;
    }
    
    setIsLoading(true);
    setError('');

    try
    {
      const response = await fetch(
        'http://172.17.26.174:5000/api/expenses', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...newExpense, amount: amountAsFloat }), }
      );

      if (!response.ok)
      {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Adding an expense failed.');
      }
      
      const addedExpense: Expense = await response.json();
      setExpenses(prev => [addedExpense, ...prev]);
      setNewExpense(initialNewExpense);

    }
    catch (err: any)
    {
      setError(err.message);
    }
    finally
    {
      setIsLoading(false);
    }
    
  };

  const handleDeleteExpense = async (idToDelete: number) =>
  {

    const originalExpenses = [...expenses];
    setExpenses(prev => prev.filter(exp => exp.id !== idToDelete));

    try
    {
      const response = await fetch(`http://172.17.26.174:5000/api/expenses/${idToDelete}`, { method: 'DELETE', } );
      if (!response.ok)
      {
        setExpenses(originalExpenses);
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to delete expense.');
      }
    }
    catch (err: any) 
    {
      setExpenses(originalExpenses);
      setError(err.message);
    }

  };

  //UI
  return (
    <div className="bg-slate-50 min-h-screen font-sans text-slate-800">
      <div className="container mx-auto p-4 md:p-8 max-w-4xl">
        <header className="text-center mb-8">
          <h1 className="text-4xl md:text-5xl font-bold text-slate-900">Expense Tracker</h1>
        </header>

        <main className="space-y-8">
          <div className="card">
            <h2 className="section-title">Add a New Expense</h2>
            <form onSubmit={handleAddExpense} className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
              <div className="md:col-span-1"><label htmlFor="date" className="form-label">Date</label><input type="date" name="date" value={newExpense.date} onChange={handleNewExpenseChange} className="form-input"/></div>
              <div className="md:col-span-2"><label htmlFor="category" className="form-label">Category</label><input type="text" name="category" value={newExpense.category} onChange={handleNewExpenseChange} className="form-input"/></div>
              <div><label htmlFor="amount" className="form-label">Amount</label><input type="number" name="amount" value={newExpense.amount} onChange={handleNewExpenseChange} className="form-input" step="0.01"/></div>
              <div><label htmlFor="currency" className="form-label">Currency</label><select name="currency" value={newExpense.currency} onChange={handleNewExpenseChange} className="form-input"><option>SEK</option><option>EUR</option></select></div>
              <div className="md:col-span-5"><button type="submit" disabled={isLoading} className="btn btn-primary w-full mt-2">{isLoading ? '' : 'Add Expense'}</button></div>
            </form>
             {error && <p className="error-message">{error}</p>}
          </div>


	  <div className="card">
	    <h2 className="section-title">Total</h2>
	    {expenses.length > 0 && (
    	      <div className="flex justify-center gap-6">
      	      {Object.entries(expenseTotals).map(
      	      ([currency, total]) =>
      	        (
          	    <div key={currency} className="total-card">
          	        <div className="text-2xl font-bold font-mono">{total.toFixed(2)}</div>
          	        <div className="text-sm text-slate-500">{currency}</div>
          	    </div>
      	        )
      	      )}
    	    </div>
 	   )}
	  </div>

          <div className="card">
             <h3 className="text-xl font-semibold mb-4">Expense record</h3>
             {isLoading && expenses.length === 0 ? (
                <p className="text-slate-500">Loading expenses...</p>
             ) : expenses.length > 0 && (
                <div className="space-y-3">
                  {expenses.map((exp) => (
                    <div key={exp.id} className="expense-item">
                      <div className="flex-grow grid grid-cols-3 md:grid-cols-4 gap-2 items-center">
                        <span>{exp.date}</span>
                        <span className="font-medium col-span-1 md:col-span-2">{exp.category}</span>
                        <span className="font-mono text-right">{exp.amount.toFixed(2)} {exp.currency}</span>
                      </div>
                      <button onClick={() => handleDeleteExpense(exp.id)} className="delete-btn group"><TrashIcon /></button>
                    </div>
                  ))}
                </div>
             )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default App;
