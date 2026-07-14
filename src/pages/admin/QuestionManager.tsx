import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import type { Question } from '../../types';
import { useToast } from '../../components/ui/Toast';
import { Modal } from '../../components/ui/Modal';
import { Plus, Edit2, Trash2, Play, Lock } from 'lucide-react';

export default function QuestionManager() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const { addToast } = useToast();

  const [formData, setFormData] = useState<{
    question_text: string;
    answer: string;
    order: number;
    type: 'text' | 'mcq';
    options: string[];
  }>({
    question_text: '',
    answer: '',
    order: 1,
    type: 'text',
    options: ['', '', '', ''],
  });

  const fetchQuestions = async () => {
    try {
      const { data, error } = await supabase
        .from('questions')
        .select('*')
        .order('order', { ascending: true });

      if (error) throw error;
      setQuestions(data || []);
    } catch (error: any) {
      addToast(error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuestions();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingQuestion) {
        const { error } = await supabase
          .from('questions')
          .update(formData)
          .eq('id', editingQuestion.id);
        if (error) throw error;
        addToast('Question updated successfully', 'success');
      } else {
        const { error } = await supabase
          .from('questions')
          .insert([formData]);
        if (error) throw error;
        addToast('Question created successfully', 'success');
      }
      setIsModalOpen(false);
      fetchQuestions();
    } catch (error: any) {
      addToast(error.message, 'error');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this question?')) return;
    try {
      const { error } = await supabase.from('questions').delete().eq('id', id);
      if (error) throw error;
      addToast('Question deleted', 'success');
      fetchQuestions();
    } catch (error: any) {
      addToast(error.message, 'error');
    }
  };

  const handleUnlock = async (id: string) => {
    try {
      // Use RPC or a transaction if possible. For simplicity here:
      // 1. Lock/close all other active questions
      await supabase.from('questions').update({ status: 'closed' }).eq('status', 'active');
      
      // 2. Unlock this question
      const { error: qError } = await supabase.from('questions').update({ status: 'active' }).eq('id', id);
      if (qError) throw qError;

      // 3. Update game_state
      const { error: gError } = await supabase.from('game_state').update({ current_question_id: id, status: 'active', updated_at: new Date().toISOString() }).eq('id', 1);
      if (gError) throw gError;

      addToast('Question unlocked!', 'success');
      fetchQuestions();
    } catch (error: any) {
      addToast(error.message, 'error');
    }
  };

  const handleLock = async (id: string) => {
    try {
      const { error: qError } = await supabase.from('questions').update({ status: 'locked' }).eq('id', id);
      if (qError) throw qError;

      const { error: gError } = await supabase.from('game_state').update({ status: 'locked', updated_at: new Date().toISOString() }).eq('id', 1);
      if (gError) throw gError;

      addToast('Question locked!', 'success');
      fetchQuestions();
    } catch (error: any) {
      addToast(error.message, 'error');
    }
  };

  const openModal = (q?: Question) => {
    if (q) {
      setEditingQuestion(q);
      setFormData({ 
        question_text: q.question_text, 
        answer: q.answer || '', 
        order: q.order,
        type: q.type || 'text',
        options: q.options || ['', '', '', '']
      });
    } else {
      setEditingQuestion(null);
      setFormData({ question_text: '', answer: '', order: questions.length + 1, type: 'text', options: ['', '', '', ''] });
    }
    setIsModalOpen(true);
  };

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Questions Manager</h1>
        <button onClick={() => openModal()} className="btn-primary">
          <Plus className="w-4 h-4" /> Add Question
        </button>
      </div>

      <div className="grid gap-4">
        {questions.map((q) => (
          <div key={q.id} className="glass-panel p-5 flex items-start justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <span className="text-sm font-mono text-gray-400 bg-white/5 px-2 py-0.5 rounded">#{q.order}</span>
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full uppercase
                  ${q.status === 'active' ? 'bg-stellar-teal/20 text-stellar-teal border border-stellar-teal/30' : ''}
                  ${q.status === 'draft' ? 'bg-gray-500/20 text-gray-400 border border-gray-500/30' : ''}
                  ${q.status === 'locked' ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30' : ''}
                  ${q.status === 'closed' ? 'bg-red-500/20 text-red-400 border border-red-500/30' : ''}
                `}>
                  {q.status}
                </span>
              </div>
              <h3 className="text-lg font-medium">
                <span className="text-gray-400 text-sm mr-2">[{q.type === 'mcq' ? 'MCQ' : 'Text'}]</span>
                {q.question_text}
              </h3>
              <p className="text-sm text-stellar-accentLight mt-1 font-mono">Answer: {q.answer}</p>
            </div>

            <div className="flex items-center gap-2">
              {q.status === 'draft' && (
                <button onClick={() => handleUnlock(q.id)} className="btn-secondary text-stellar-teal hover:border-stellar-teal">
                  <Play className="w-4 h-4" /> Unlock
                </button>
              )}
              {q.status === 'active' && (
                <button onClick={() => handleLock(q.id)} className="btn-secondary text-orange-400 hover:border-orange-400">
                  <Lock className="w-4 h-4" /> Lock
                </button>
              )}
              
              <button onClick={() => openModal(q)} className="p-2 bg-white/5 rounded-xl hover:bg-white/10 text-gray-300">
                <Edit2 className="w-4 h-4" />
              </button>
              
              {q.status !== 'active' && (
                <button onClick={() => handleDelete(q.id)} className="p-2 bg-red-500/10 rounded-xl hover:bg-red-500/20 text-red-400">
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}

        {!loading && questions.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            No questions created yet.
          </div>
        )}
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingQuestion ? 'Edit Question' : 'Add Question'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="input-label">Question Type</label>
            <div className="flex gap-4 mb-4">
              <label className="flex items-center gap-2 text-gray-300">
                <input
                  type="radio"
                  name="qtype"
                  checked={formData.type === 'text'}
                  onChange={() => setFormData({ ...formData, type: 'text', options: [] })}
                  className="accent-stellar-accentLight"
                />
                Text Input
              </label>
              <label className="flex items-center gap-2 text-gray-300">
                <input
                  type="radio"
                  name="qtype"
                  checked={formData.type === 'mcq'}
                  onChange={() => setFormData({ ...formData, type: 'mcq', options: ['', '', '', ''] })}
                  className="accent-stellar-accentLight"
                />
                Multiple Choice
              </label>
            </div>
          </div>

          <div>
            <label className="input-label">Question Text</label>
            <textarea
              required
              className="input-field min-h-[80px] resize-y"
              value={formData.question_text}
              onChange={(e) => setFormData({ ...formData, question_text: e.target.value })}
            />
          </div>

          {formData.type === 'mcq' ? (
            <div className="space-y-3 bg-white/5 p-4 rounded-xl border border-white/10">
              <label className="input-label">Options</label>
              {formData.options.map((opt, i) => (
                <input
                  key={i}
                  type="text"
                  required
                  className="input-field"
                  placeholder={`Option ${i + 1}`}
                  value={opt}
                  onChange={(e) => {
                    const newOptions = [...formData.options];
                    newOptions[i] = e.target.value;
                    setFormData({ ...formData, options: newOptions });
                  }}
                />
              ))}
              <div className="pt-2">
                <label className="input-label">Correct Answer</label>
                <select
                  required
                  className="input-field"
                  value={formData.answer}
                  onChange={(e) => setFormData({ ...formData, answer: e.target.value })}
                >
                  <option value="">Select the correct option...</option>
                  {formData.options.filter(o => o.trim() !== '').map((opt, i) => (
                    <option key={i} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>
            </div>
          ) : (
            <div>
              <label className="input-label">Correct Answer</label>
              <input
                type="text"
                required
                className="input-field"
                value={formData.answer}
                onChange={(e) => setFormData({ ...formData, answer: e.target.value })}
              />
            </div>
          )}
          <div>
            <label className="input-label">Order</label>
            <input
              type="number"
              required
              className="input-field w-32"
              value={formData.order}
              onChange={(e) => setFormData({ ...formData, order: parseInt(e.target.value) })}
            />
          </div>
          
          <div className="pt-4 flex justify-end gap-3">
            <button type="button" onClick={() => setIsModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              {editingQuestion ? 'Save Changes' : 'Create Question'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
