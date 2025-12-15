'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { AlertCircle, Copy, Download, Menu, X, Clock, FileText } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'

interface Summary {
  id: string
  title: string
  keyPoints: string[]
  mainTakeaways: string
  metadata: {
    originalWordCount: number
    summaryWordCount: number
    readingTimeSaved: string
    summaryLengthType: string
  }
  timestamp: string
}

interface ApiResponse {
  success: boolean
  response?: {
    result?: {
      title: string
      key_points: string[]
      main_takeaways: string
      metadata: {
        original_word_count: number
        summary_word_count: number
        reading_time_saved: string
        summary_length_type: string
      }
    }
  }
  raw_response?: string
}

export default function HomePage() {
  const [inputMethod, setInputMethod] = useState<'url' | 'text'>('url')
  const [urlInput, setUrlInput] = useState('')
  const [textInput, setTextInput] = useState('')
  const [summaryLength, setSummaryLength] = useState<'brief' | 'standard' | 'detailed'>('standard')
  const [loading, setLoading] = useState(false)
  const [currentSummary, setCurrentSummary] = useState<Summary | null>(null)
  const [history, setHistory] = useState<Summary[]>([])
  const [showHistory, setShowHistory] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Load history from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('summaryHistory')
    if (saved) {
      try {
        setHistory(JSON.parse(saved))
      } catch (e) {
        console.error('Failed to load history:', e)
      }
    }
  }, [])

  // Save history to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('summaryHistory', JSON.stringify(history))
  }, [history])

  const handleSummarize = async () => {
    setError(null)
    setLoading(true)

    try {
      const content = inputMethod === 'url' ? urlInput : textInput

      if (!content.trim()) {
        setError(
          inputMethod === 'url'
            ? 'Please enter a valid URL'
            : 'Please enter article text'
        )
        setLoading(false)
        return
      }

      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Please summarize this ${inputMethod === 'url' ? 'article from the URL' : 'article text'} with a ${summaryLength} summary:\n\n${content}`,
          agent_id: '69400fa39188cfbc911ca386',
        }),
      })

      const data: ApiResponse = await response.json()

      if (data.success && data.response?.result) {
        const result = data.response.result
        const newSummary: Summary = {
          id: Date.now().toString(),
          title: result.title || 'Untitled Article',
          keyPoints: result.key_points || [],
          mainTakeaways: result.main_takeaways || '',
          metadata: {
            originalWordCount: result.metadata?.original_word_count || 0,
            summaryWordCount: result.metadata?.summary_word_count || 0,
            readingTimeSaved: result.metadata?.reading_time_saved || '',
            summaryLengthType: result.metadata?.summary_length_type || 'standard',
          },
          timestamp: new Date().toISOString(),
        }

        setCurrentSummary(newSummary)
        setHistory([newSummary, ...history.slice(0, 19)])
        setUrlInput('')
        setTextInput('')
      } else {
        setError('Failed to generate summary. Please try again.')
      }
    } catch (err) {
      console.error('Error:', err)
      setError('An error occurred while summarizing. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleCopy = () => {
    if (currentSummary) {
      const text = `${currentSummary.title}\n\nKey Points:\n${currentSummary.keyPoints
        .map((p) => `• ${p}`)
        .join('\n')}\n\nMain Takeaways:\n${currentSummary.mainTakeaways}`
      navigator.clipboard.writeText(text)
    }
  }

  const handleDownload = () => {
    if (currentSummary) {
      const text = `${currentSummary.title}\n\nKey Points:\n${currentSummary.keyPoints
        .map((p) => `• ${p}`)
        .join('\n')}\n\nMain Takeaways:\n${currentSummary.mainTakeaways}\n\nMetadata:\nOriginal Word Count: ${
        currentSummary.metadata.originalWordCount
      }\nSummary Word Count: ${currentSummary.metadata.summaryWordCount}\nReading Time Saved: ${
        currentSummary.metadata.readingTimeSaved
      }`

      const blob = new Blob([text], { type: 'text/plain' })
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${currentSummary.title}.txt`
      a.click()
      window.URL.revokeObjectURL(url)
    }
  }

  const loadFromHistory = (summary: Summary) => {
    setCurrentSummary(summary)
    setShowHistory(false)
  }

  const clearHistory = () => {
    setHistory([])
    if (currentSummary && !history.some((s) => s.id === currentSummary.id)) {
      setCurrentSummary(null)
    }
  }

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-slate-900">Article Summarizer</h1>
          <button
            onClick={() => setShowHistory(!showHistory)}
            className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
          >
            {showHistory ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-8 flex gap-8">
        {/* Main Content */}
        <div className="flex-1">
          <div className="space-y-6">
            {/* Input Section */}
            <Card className="border border-slate-200 shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg text-slate-900">Summarize Article</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Input Method Tabs */}
                <Tabs
                  value={inputMethod}
                  onValueChange={(value) => setInputMethod(value as 'url' | 'text')}
                >
                  <TabsList className="w-full">
                    <TabsTrigger value="url" className="flex-1">
                      Paste URL
                    </TabsTrigger>
                    <TabsTrigger value="text" className="flex-1">
                      Paste Text
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="url" className="space-y-4">
                    <Input
                      placeholder="Enter blog article URL..."
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      className="border-slate-200"
                    />
                  </TabsContent>

                  <TabsContent value="text" className="space-y-4">
                    <Textarea
                      placeholder="Paste article content here..."
                      value={textInput}
                      onChange={(e) => setTextInput(e.target.value)}
                      className="border-slate-200 min-h-48 resize-none"
                    />
                    <div className="text-xs text-slate-500">
                      {textInput.length} characters
                    </div>
                  </TabsContent>
                </Tabs>

                <Separator />

                {/* Summary Length Selector */}
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-3">
                    Summary Length
                  </label>
                  <div className="flex gap-2">
                    {(['brief', 'standard', 'detailed'] as const).map((length) => (
                      <button
                        key={length}
                        onClick={() => setSummaryLength(length)}
                        className={`px-4 py-2 rounded-lg font-medium text-sm transition-colors ${
                          summaryLength === length
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {length.charAt(0).toUpperCase() + length.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Error Message */}
                {error && (
                  <Alert className="bg-red-50 border-red-200">
                    <AlertCircle className="h-4 w-4 text-red-600" />
                    <AlertDescription className="text-red-700">{error}</AlertDescription>
                  </Alert>
                )}

                {/* Summarize Button */}
                <Button
                  onClick={handleSummarize}
                  disabled={loading}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2"
                >
                  {loading ? 'Summarizing...' : 'Summarize'}
                </Button>
              </CardContent>
            </Card>

            {/* Summary Output Section */}
            {currentSummary && (
              <Card className="border border-slate-200 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-slate-900">{currentSummary.title}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Metadata */}
                  <div className="grid grid-cols-3 gap-4">
                    <div className="bg-slate-50 p-3 rounded-lg">
                      <div className="flex items-center gap-2 text-slate-600 text-xs font-medium mb-1">
                        <FileText size={14} />
                        Original Length
                      </div>
                      <div className="text-lg font-semibold text-slate-900">
                        {currentSummary.metadata.originalWordCount}
                      </div>
                      <div className="text-xs text-slate-500">words</div>
                    </div>
                    <div className="bg-slate-50 p-3 rounded-lg">
                      <div className="flex items-center gap-2 text-slate-600 text-xs font-medium mb-1">
                        <FileText size={14} />
                        Summary Length
                      </div>
                      <div className="text-lg font-semibold text-slate-900">
                        {currentSummary.metadata.summaryWordCount}
                      </div>
                      <div className="text-xs text-slate-500">words</div>
                    </div>
                    <div className="bg-slate-50 p-3 rounded-lg">
                      <div className="flex items-center gap-2 text-slate-600 text-xs font-medium mb-1">
                        <Clock size={14} />
                        Time Saved
                      </div>
                      <div className="text-lg font-semibold text-slate-900">
                        {currentSummary.metadata.readingTimeSaved}
                      </div>
                      <div className="text-xs text-slate-500">approx</div>
                    </div>
                  </div>

                  <Separator />

                  {/* Key Points */}
                  <div>
                    <h3 className="font-semibold text-slate-900 mb-3">Key Points</h3>
                    <ul className="space-y-2">
                      {currentSummary.keyPoints.map((point, idx) => (
                        <li
                          key={idx}
                          className="flex gap-3 text-slate-700 text-sm leading-relaxed"
                        >
                          <span className="text-blue-600 font-bold mt-0.5">•</span>
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Separator />

                  {/* Main Takeaways */}
                  <div>
                    <h3 className="font-semibold text-slate-900 mb-3">Main Takeaways</h3>
                    <p className="text-slate-700 leading-relaxed text-sm">
                      {currentSummary.mainTakeaways}
                    </p>
                  </div>

                  <Separator />

                  {/* Action Buttons */}
                  <div className="flex gap-3">
                    <Button
                      onClick={handleCopy}
                      variant="outline"
                      className="flex-1 border-slate-200 text-slate-700 hover:bg-slate-50"
                    >
                      <Copy size={16} className="mr-2" />
                      Copy
                    </Button>
                    <Button
                      onClick={handleDownload}
                      variant="outline"
                      className="flex-1 border-slate-200 text-slate-700 hover:bg-slate-50"
                    >
                      <Download size={16} className="mr-2" />
                      Download
                    </Button>
                    <Button
                      onClick={() => {
                        setCurrentSummary(null)
                        setUrlInput('')
                        setTextInput('')
                      }}
                      variant="outline"
                      className="flex-1 border-slate-200 text-slate-700 hover:bg-slate-50"
                    >
                      Summarize Another
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Sample Data Display */}
            {!currentSummary && (
              <Card className="border border-slate-200 shadow-sm bg-slate-50">
                <CardHeader>
                  <CardTitle className="text-slate-900">Example Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-slate-600">
                    Paste an article URL or text above to get started. Here's what you'll receive:
                  </p>
                  <div className="bg-white p-4 rounded-lg space-y-3 border border-slate-200">
                    <div>
                      <h4 className="font-semibold text-slate-900 text-sm mb-2">Key Points</h4>
                      <ul className="space-y-1">
                        <li className="flex gap-2 text-slate-700 text-xs">
                          <span className="text-blue-600">•</span>
                          <span>Main insight or argument from the article</span>
                        </li>
                        <li className="flex gap-2 text-slate-700 text-xs">
                          <span className="text-blue-600">•</span>
                          <span>Supporting evidence or important detail</span>
                        </li>
                        <li className="flex gap-2 text-slate-700 text-xs">
                          <span className="text-blue-600">•</span>
                          <span>Critical takeaway or conclusion</span>
                        </li>
                      </ul>
                    </div>
                    <div>
                      <h4 className="font-semibold text-slate-900 text-sm mb-2">
                        Main Takeaways
                      </h4>
                      <p className="text-slate-700 text-xs leading-relaxed">
                        A cohesive 2-3 sentence summary capturing the essence of the article and
                        why it matters.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* History Sidebar */}
        {showHistory && (
          <aside className="w-80 flex-shrink-0">
            <Card className="border border-slate-200 shadow-sm h-full flex flex-col">
              <CardHeader className="border-b border-slate-200">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-slate-900">History</CardTitle>
                  {history.length > 0 && (
                    <button
                      onClick={clearHistory}
                      className="text-xs font-medium text-red-600 hover:text-red-700 transition-colors"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="flex-1 overflow-y-auto p-4">
                {history.length === 0 ? (
                  <p className="text-sm text-slate-500">No summaries yet</p>
                ) : (
                  <div className="space-y-2">
                    {history.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => loadFromHistory(item)}
                        className={`w-full text-left p-3 rounded-lg transition-colors ${
                          currentSummary?.id === item.id
                            ? 'bg-blue-50 border border-blue-200'
                            : 'hover:bg-slate-100 border border-slate-200'
                        }`}
                      >
                        <h4 className="font-medium text-slate-900 text-sm truncate">
                          {item.title}
                        </h4>
                        <p className="text-xs text-slate-500 mt-1">
                          {new Date(item.timestamp).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </aside>
        )}
      </div>
    </div>
  )
}
