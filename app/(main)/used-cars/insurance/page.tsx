"use client"

import { useState } from "react"
import { Shield, Car, CreditCard, Phone, CheckCircle, Star } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"


export default function CarInsurancePage() {
  const [formData, setFormData] = useState({
    carBrand: "",
    carModel: "",
    carVariant: "",
    registrationYear: "",
    registrationNumber: "",
    city: "",
    name: "",
    phone: "",
    email: "",
    previousInsurer: "",
    claimHistory: "",
  })

  const [showQuotes, setShowQuotes] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")

  // No live insurer integration yet: send the details as a callback request instead of
  // showing made-up quotes.
  const handleGetQuotes = async () => {
    setError("")
    if (!formData.name.trim() || formData.phone.replace(/\D/g, "").length !== 10) {
      setError("Enter your name and a 10-digit mobile number so we can call you back.")
      return
    }
    setSubmitting(true)
    try {
      const res = await fetch("/api/form", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name,
          mobile: formData.phone,
          city: formData.city || undefined,
          carName: [formData.carBrand, formData.carModel, formData.carVariant].filter(Boolean).join(" ") || undefined,
          source: "insurance_quote",
        }),
      })
      if (!res.ok) {
        const d = await res.json().catch(() => ({}))
        setError(d.error || "Something went wrong. Please try again.")
        return
      }
      setShowQuotes(true)
    } catch {
      setError("Something went wrong. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }


  const insuranceFeatures = [
    {
      icon: Shield,
      title: "Comprehensive Coverage",
      description: "Complete protection against accidents, theft, and natural disasters",
    },
    {
      icon: Car,
      title: "Instant Policy Issuance",
      description: "Get your insurance policy issued instantly online",
    },
    {
      icon: CreditCard,
      title: "Easy Premium Payment",
      description: "Multiple payment options with EMI facilities available",
    },
    {
      icon: Phone,
      title: "24x7 Claim Support",
      description: "Round-the-clock claim assistance and support",
    },
  ]

  return (
    <div className="container mx-auto px-4 py-6">
      <Breadcrumb className="mb-6">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="/">Home</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink href="/used-cars">Used Cars</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Car Insurance</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-slate-800 mb-4">Car Insurance</h1>
          <p className="text-slate-600">Compare and buy the best car insurance policy for your vehicle</p>
        </div>

        {/* Features */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          {insuranceFeatures.map((feature, index) => (
            <Card key={index} className="text-center">
              <CardContent className="p-6">
                <feature.icon className="w-12 h-12 mx-auto text-blue-700 mb-4" />
                <h3 className="font-semibold text-lg mb-2">{feature.title}</h3>
                <p className="text-slate-600 text-sm">{feature.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {!showQuotes ? (
          /* Quote Form */
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Get Insurance Quotes</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="font-semibold text-lg">Car Details</h3>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="carBrand">Car Brand</Label>
                      <Select
                        value={formData.carBrand}
                        onValueChange={(value) => setFormData({ ...formData, carBrand: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select Brand" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="maruti">Maruti Suzuki</SelectItem>
                          <SelectItem value="hyundai">Hyundai</SelectItem>
                          <SelectItem value="honda">Honda</SelectItem>
                          <SelectItem value="tata">Tata</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="carModel">Car Model</Label>
                      <Select
                        value={formData.carModel}
                        onValueChange={(value) => setFormData({ ...formData, carModel: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select Model" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="swift">Swift</SelectItem>
                          <SelectItem value="creta">Creta</SelectItem>
                          <SelectItem value="city">City</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="carVariant">Car Variant</Label>
                    <Select
                      value={formData.carVariant}
                      onValueChange={(value) => setFormData({ ...formData, carVariant: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select Variant" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="lxi">LXI</SelectItem>
                        <SelectItem value="vxi">VXI</SelectItem>
                        <SelectItem value="zxi">ZXI</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="registrationYear">Registration Year</Label>
                      <Select
                        value={formData.registrationYear}
                        onValueChange={(value) => setFormData({ ...formData, registrationYear: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select Year" />
                        </SelectTrigger>
                        <SelectContent>
                          {Array.from({ length: 15 }, (_, i) => 2024 - i).map((year) => (
                            <SelectItem key={year} value={year.toString()}>
                              {year}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="city">City</Label>
                      <Select
                        value={formData.city}
                        onValueChange={(value) => setFormData({ ...formData, city: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select City" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="mumbai">Mumbai</SelectItem>
                          <SelectItem value="delhi">Delhi</SelectItem>
                          <SelectItem value="bangalore">Bangalore</SelectItem>
                          <SelectItem value="pune">Pune</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="registrationNumber">Registration Number (Optional)</Label>
                    <Input
                      id="registrationNumber"
                      type="text"
                      placeholder="e.g., MH01AB1234"
                      value={formData.registrationNumber}
                      onChange={(e) => setFormData({ ...formData, registrationNumber: e.target.value })}
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="font-semibold text-lg">Personal Details</h3>

                  <div>
                    <Label htmlFor="name">Full Name</Label>
                    <Input
                      id="name"
                      type="text"
                      placeholder="Enter your full name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    />
                  </div>

                  <div>
                    <Label htmlFor="phone">Phone Number</Label>
                    <Input
                      id="phone"
                      type="tel"
                      placeholder="Enter your phone number"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    />
                  </div>

                  <div>
                    <Label htmlFor="email">Email Address</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="Enter your email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />
                  </div>

                  <div>
                    <Label htmlFor="previousInsurer">Previous Insurer (Optional)</Label>
                    <Select
                      value={formData.previousInsurer}
                      onValueChange={(value) => setFormData({ ...formData, previousInsurer: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select Previous Insurer" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="hdfc">HDFC ERGO</SelectItem>
                        <SelectItem value="icici">ICICI Lombard</SelectItem>
                        <SelectItem value="bajaj">Bajaj Allianz</SelectItem>
                        <SelectItem value="tata">Tata AIG</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="claimHistory">Claim History</Label>
                    <Select
                      value={formData.claimHistory}
                      onValueChange={(value) => setFormData({ ...formData, claimHistory: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select Claim History" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="no-claim">No Previous Claims</SelectItem>
                        <SelectItem value="1-claim">1 Claim in Last 3 Years</SelectItem>
                        <SelectItem value="2-claims">2+ Claims in Last 3 Years</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              {error && <p className="text-sm text-red-600 mt-4">{error}</p>}
              <Button onClick={handleGetQuotes} disabled={submitting} className="w-full mt-6" size="lg">
                {submitting ? "Sending…" : "Request Insurance Quotes"}
              </Button>
              <p className="text-xs text-slate-500 mt-2 text-center">We&apos;ll call you back with quotes. No payment needed.</p>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="p-8 text-center">
              <CheckCircle className="w-10 h-10 text-green-600 mx-auto mb-3" />
              <h2 className="text-xl font-bold mb-2">Request received</h2>
              <p className="text-slate-600 text-sm mb-6">Thanks, {formData.name.split(" ")[0] || "there"}. We&apos;ll call you on {formData.phone} with insurance quotes for your car.</p>
              <Button variant="outline" onClick={() => setShowQuotes(false)}>Edit details</Button>
            </CardContent>
          </Card>
        )}

      </div>
    </div>
  )
}
