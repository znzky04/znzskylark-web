import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { contactEmails, contactPhone, contactWechat } from '../../content/site'

export function ContactLinks({ iconSize }: { iconSize: number }) {
  return <>
    {contactEmails.map(email => <a key={email} href={`mailto:${email}`}>{email} <ArrowUpRight size={iconSize} aria-hidden="true" /></a>)}
    <a href={`tel:+86${contactPhone}`}>电话 {contactPhone} <ArrowUpRight size={iconSize} aria-hidden="true" /></a>
    <span className="contact-wechat">微信 {contactWechat}</span>
    <Link to="/notes/new?category=messages">公开留言 <ArrowUpRight size={iconSize} aria-hidden="true" /></Link>
  </>
}
